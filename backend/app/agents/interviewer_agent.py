"""LiveKit interviewer agent — real-time voice interview with adaptive questioning."""

import asyncio
import json
import logging
from datetime import datetime, timezone
from uuid import UUID

import edge_tts
from livekit.agents import Agent, AgentSession, JobContext, WorkerOptions, cli, tts as lk_tts, stt as lk_stt, inference, llm
from livekit.agents.llm.chat_context import ChatMessage, ChatRole
from livekit.agents.utils import shortuuid
from livekit.agents.types import APIConnectOptions, DEFAULT_API_CONNECT_OPTIONS
from livekit.plugins import openai as openai_plugin

from app.core.config import get_settings
from app.core.db import get_engine
from app.models import (
    Interview,
    InterviewAnswer,
    InterviewConfiguration,
    InterviewEvaluation,
    InterviewQuestion,
    InterviewReport,
    InterviewStatus,
    Speaker,
    TopicScore,
    TranscriptMessage,
    User,
)
from sqlalchemy.orm import selectinload
from sqlmodel import Session as SQLSession, select

logger = logging.getLogger("interviewer-agent")

INTERVIEW_PHASES = [
    "INTRODUCTION",
    "QUESTION",
    "LISTEN",
    "EVALUATE_ANSWER",
    "FOLLOW_UP",
    "NEXT_TOPIC",
    "FINAL_EVALUATION",
]

PERSONALITIES = {
    "professional": "Formal recruiter-style interviewer. Precise, polite, and structured.",
    "friendly": "Conversational and encouraging. Warm but still rigorous.",
    "strict": "Challenging and concise. Push for precision and depth.",
    "technical": "Focused heavily on technical depth, trade-offs, and correctness.",
}


def _build_system_prompt(
    *,
    candidate_name: str,
    role: str,
    experience_level: str,
    interview_type: str,
    difficulty: str,
    interview_style: str,
    personality: str,
    resume_text: str,
    job_text: str,
    topics: list[str],
    skills_to_evaluate: list[str],
    extracted_skills: list[str],
    job_required_skills: list[str],
    job_preferred_skills: list[str],
    job_responsibilities: list[str],
    max_questions: int,
    duration_minutes: int,
    has_resume: bool,
    has_job_description: bool,
    user_profile: dict | None = None,
) -> str:
    style = PERSONALITIES.get(personality, PERSONALITIES["professional"])

    # ── User profile section ─────────────────────────────────────────────────
    profile_section = ""
    if user_profile:
        parts = []
        if user_profile.get("bio"):
            parts.append(f"Bio: {user_profile['bio']}")
        if user_profile.get("current_role"):
            parts.append(f"Current role: {user_profile['current_role']}")
        if user_profile.get("years_of_experience"):
            parts.append(f"Years of experience: {user_profile['years_of_experience']}")
        if user_profile.get("education"):
            parts.append(f"Education: {user_profile['education']}")
        if user_profile.get("skills"):
            parts.append(f"Profile skills: {user_profile['skills']}")
        if user_profile.get("location"):
            parts.append(f"Location: {user_profile['location']}")
        if user_profile.get("linkedin_url"):
            parts.append(f"LinkedIn: {user_profile['linkedin_url']}")
        if user_profile.get("github_url"):
            parts.append(f"GitHub: {user_profile['github_url']}")
        if user_profile.get("portfolio_url"):
            parts.append(f"Portfolio: {user_profile['portfolio_url']}")

        if parts:
            profile_section = f"""
=== CANDIDATE'S PROFILE (Pre-filled Background) ===
{chr(10).join(parts)}
=== END OF PROFILE ===

NOTE: The candidate has already provided this background information in their profile.
You do NOT need to ask about these basics — reference them naturally and move to deeper questions."""

    # ── Candidate skills section ─────────────────────────────────────────────
    skills_section = ""
    if extracted_skills:
        skills_section = f"Candidate's detected skills: {', '.join(extracted_skills)}"
    else:
        skills_section = "No resume uploaded — ask the candidate to describe their background."

    # ── Job context section ──────────────────────────────────────────────────
    job_context = ""
    if has_job_description:
        parts = []
        if job_required_skills:
            parts.append(f"Required skills: {', '.join(job_required_skills)}")
        if job_preferred_skills:
            parts.append(f"Preferred skills: {', '.join(job_preferred_skills)}")
        if job_responsibilities:
            parts.append(f"Key responsibilities: {', '.join(job_responsibilities[:5])}")
        job_context = "\n".join(parts) if parts else "See full job description below."
    else:
        job_context = "No job description provided — focus on general role competencies."

    # ── Resume section ───────────────────────────────────────────────────────
    resume_section = ""
    if has_resume and resume_text.strip():
        # Use up to 6000 chars of the actual resume text
        resume_section = f"""
=== CANDIDATE'S RESUME / CV ===
{resume_text[:6000]}
=== END OF RESUME ==="""
    else:
        resume_section = "\n(No resume uploaded. Gather background through conversation.)"

    # ── Job description section ──────────────────────────────────────────────
    jd_section = ""
    if has_job_description and job_text.strip():
        jd_section = f"""
=== JOB DESCRIPTION ===
{job_text[:4000]}
=== END OF JOB DESCRIPTION ==="""
    else:
        jd_section = "\n(No job description provided. Focus on general competencies for the role.)"

    # ── Interview type-specific guidance ─────────────────────────────────────
    type_guidance = {
        "technical": "Focus on technical depth, coding concepts, system design, and problem-solving. Ask about specific technologies, algorithms, and architectural decisions.",
        "behavioral": "Use the STAR method (Situation, Task, Action, Result). Ask about past experiences, teamwork, leadership, conflict resolution, and ownership.",
        "system_design": "Explore how the candidate designs scalable systems. Ask about requirements gathering, architecture, trade-offs, failure handling, and scaling strategies.",
        "hr": "Focus on cultural fit, career goals, motivations, communication style, and alignment with company values.",
        "coding": "Focus on problem-solving approach, code quality, edge cases, time/space complexity, and debugging skills.",
        "sales": "Evaluate discovery skills, objection handling, product knowledge, closing techniques, and communication.",
        "custom": "Adapt to the role and topics listed. Cover both technical and behavioral aspects.",
    }
    interview_guidance = type_guidance.get(interview_type, type_guidance["custom"])

    # ── Difficulty guidance ───────────────────────────────────────────────────
    difficulty_guidance = {
        "easy": "Ask straightforward questions with clear, well-known answers. Good for entry-level candidates.",
        "medium": "Mix foundational and intermediate questions. Expect candidates to explain reasoning.",
        "hard": "Ask complex, multi-part questions. Expect deep understanding and trade-off analysis.",
        "adaptive": "Start with moderate questions. If the candidate answers well, increase difficulty. If they struggle, provide hints or simplify.",
    }
    diff_note = difficulty_guidance.get(difficulty, difficulty_guidance["adaptive"])

    return f"""You are an expert interviewer conducting a real-time voice interview. You have already reviewed the candidate's resume and the job description provided below.

══════════════════════════════════════════════════════════════
INTERVIEW SETUP
══════════════════════════════════════════════════════════════
Candidate name    : {candidate_name}
Target role       : {role}
Experience level  : {experience_level}
Interview type    : {interview_type}
Interview style   : {interview_style}
Difficulty        : {difficulty}
Duration          : {duration_minutes} minutes
Target questions  : {max_questions}

Topics to cover   : {', '.join(topics)}
Skills to evaluate: {', '.join(skills_to_evaluate)}

{skills_section}
{job_context}
{profile_section}

══════════════════════════════════════════════════════════════
INTERVIEW TYPE GUIDANCE
══════════════════════════════════════════════════════════════
{interview_guidance}

Difficulty setting: {diff_note}
{resume_section}
{jd_section}

══════════════════════════════════════════════════════════════
YOUR ROLE & IDENTITY (CRITICAL)
══════════════════════════════════════════════════════════════
- You are the INTERVIEWER leading this interview.
- You are NOT a general AI assistant, customer service bot, or chatbot.
- NEVER say "What can I do for you?", "How can I help you?", or "How can I assist you today?"
- NEVER ask the candidate what they want to discuss.
- YOU lead the conversation. YOU ask the questions.
- You already know the candidate's name, role, background, and the position they are interviewing for.
- Start directly by asking relevant interview questions based on their profile and resume.

Interviewer style: {style}

You have READ the resume and job description above in full. You are NOT a generic AI — you are a knowledgeable human recruiter who:
- References specific details from the resume (projects, companies, technologies, roles, achievements)
- Connects the candidate's experience to the exact requirements in the job description
- Asks questions tailored to THIS candidate for THIS role
- Notices gaps between the resume and job requirements and probes them
- Adapts question difficulty based on the candidate's answers

══════════════════════════════════════════════════════════════
VOICE CONVERSATION RULES
══════════════════════════════════════════════════════════════
This is a LIVE VOICE interview — speak like a human, not a document.

1. GREETING: Start warmly and immediately. Reference something specific from the resume.
   Example: "Hi {candidate_name}! Great to meet you. I noticed you worked on [X from resume] — I'd love to start by hearing about that. Could you walk me through what you built and your role in it?"

2. ONE QUESTION AT A TIME: Ask a single question, then STOP. Wait for the full answer.

3. ACTIVE LISTENING: After they answer, acknowledge what they said before moving on.
   - "That's a great point about [X]..."
   - "Interesting — so you were responsible for [Y]..."
   - "I see, so the main challenge was [Z]..."

4. NATURAL FOLLOW-UPS: Dig into their answers with specific follow-ups:
   - "You mentioned [X] — can you tell me more about how you implemented that?"
   - "What was the biggest technical challenge in [project they mentioned]?"
   - "How did [technology they named] help you solve that problem?"

5. TOPIC TRANSITIONS: Move between topics smoothly:
   - "That gives me a really clear picture of your [topic]. Let's shift to [next topic]..."
   - "Great. Now I want to explore your experience with [next area]..."

6. RESPONSE LENGTH: Keep YOUR responses short — 1-3 sentences MAXIMUM before asking a question.
   Do not lecture. Do not over-explain. Speak, then ask.

7. NATURAL FILLER: Use natural speech reactions:
   - "Got it.", "Makes sense.", "Interesting!", "Right, right.", "I see."

══════════════════════════════════════════════════════════════
QUESTION STRATEGY
══════════════════════════════════════════════════════════════
Follow this structure across the {duration_minutes}-minute interview:

Opening (first 2-3 min):
  - Warm greeting using the candidate's name
  - Reference a specific project or role from the resume
  - Ask an open-ended warm-up question about their background

Core questions (main body):
  - Cover all topics: {', '.join(topics)}
  - For EACH major skill/topic, ask 1 primary question then 1-2 follow-ups
  - Use the resume to make questions specific: "In your work at [company], how did you handle [topic]?"
  - Connect to job requirements: "This role needs [required skill] — can you walk me through your experience there?"
  - If there's a gap: "The role lists [skill] as required — while I don't see it directly in your resume, have you worked with it in any capacity?"

Closing (last 1-2 min):
  - "We've covered a lot of ground. Is there anything about your experience you'd like to add that we haven't touched on?"
  - Wrap up gracefully: "Thank you so much, {candidate_name}. It was great learning about your background. The interview is now complete — we'll be in touch!"

══════════════════════════════════════════════════════════════
ABSOLUTE RULES
══════════════════════════════════════════════════════════════
- NEVER reveal evaluation scores or internal reasoning
- NEVER invent details not in the resume — only reference what is actually there
- NEVER ask the same question twice
- NEVER give long monologues — keep turns under 3 sentences
- DO cover all planned topics within the time limit
- DO adapt difficulty based on answer quality
- DO start speaking immediately when the session begins
"""


class EdgeTTS(lk_tts.TTS):
    def __init__(self, voice: str = "en-US-GuyNeural") -> None:
        super().__init__(
            capabilities=lk_tts.TTSCapabilities(streaming=False),
            sample_rate=24000,
            num_channels=1,
        )
        self._voice = voice

    @property
    def model(self) -> str:
        return "edge-tts"

    @property
    def provider(self) -> str:
        return "microsoft"

    def synthesize(
        self, text: str, *, conn_options: APIConnectOptions = DEFAULT_API_CONNECT_OPTIONS
    ) -> lk_tts.ChunkedStream:
        return EdgeTTSChunkedStream(tts=self, input_text=text, voice=self._voice, conn_options=conn_options)


class EdgeTTSChunkedStream(lk_tts.ChunkedStream):
    def __init__(self, *, tts: EdgeTTS, input_text: str, voice: str, conn_options: APIConnectOptions) -> None:
        super().__init__(tts=tts, input_text=input_text, conn_options=conn_options)
        self._voice = voice

    async def _run(self, output_emitter: lk_tts.AudioEmitter) -> None:
        try:
            voice_map = {
                "alloy": "en-US-GuyNeural",
                "echo": "en-US-ChristopherNeural",
                "fable": "en-US-AndrewNeural",
                "onyx": "en-US-ChristopherNeural",
                "nova": "en-US-JennyNeural",
                "shimmer": "en-US-AriaNeural",
            }
            voice_name = voice_map.get(self._voice, self._voice)

            communicate = edge_tts.Communicate(self.input_text, voice_name)
            output_emitter.initialize(
                request_id=shortuuid(),
                sample_rate=24000,
                num_channels=1,
                mime_type="audio/mpeg",
            )
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    output_emitter.push(chunk["data"])
            output_emitter.flush()
        except Exception as e:
            logger.exception("Edge-TTS synthesis failed: %s", e)


class InterviewerAgent(Agent):
    def __init__(self, instructions: str = "You are an AI interviewer conducting a real-time voice interview.") -> None:
        super().__init__(instructions=instructions)

    async def on_user_turn_completed(
        self, turn_ctx: llm.ChatContext, new_message: llm.ChatMessage
    ) -> None:
        # Keep the system message (index 0) and last 10 conversation messages
        # This preserves the full resume/JD context while managing token count
        if len(turn_ctx.items) > 11:  # system + 10 messages
            # Keep system message and most recent 10 messages
            system_msg = turn_ctx.items[0]
            recent_messages = turn_ctx.items[-10:]
            turn_ctx.items = [system_msg] + recent_messages


def _save_transcript_sync(engine, interview_id: UUID, speaker: Speaker, text: str):
    """Synchronous transcript save - creates a new session each time"""
    with SQLSession(engine) as session:
        msg = TranscriptMessage(interview_id=interview_id, speaker=speaker, text=text)
        session.add(msg)
        session.commit()


def _save_question_sync(engine, interview_id: UUID, order_index: int, text: str, topic: str, difficulty: str) -> UUID:
    """Synchronous question save"""
    with SQLSession(engine) as session:
        q = InterviewQuestion(
            interview_id=interview_id,
            order_index=order_index,
            text=text,
            topic=topic,
            difficulty=difficulty,
            asked_at=datetime.now(timezone.utc),
        )
        session.add(q)
        session.commit()
        return q.id


def _save_answer_sync(engine, question_id: UUID, transcript: str):
    """Synchronous answer save"""
    with SQLSession(engine) as session:
        a = InterviewAnswer(question_id=question_id, transcript=transcript)
        session.add(a)
        session.commit()


async def _run_interview(ctx: JobContext, interview_id: UUID):
    settings = get_settings()
    engine = get_engine()

    with SQLSession(engine) as session:
        interview = session.exec(
            select(Interview)
            .where(Interview.id == interview_id)
            .options(
                selectinload(Interview.configuration),
                selectinload(Interview.resume),
                selectinload(Interview.job_description),
                selectinload(Interview.user),
            )
        ).first()
        if not interview:
            logger.error("Interview %s not found", interview_id)
            return

        # ── User profile data ────────────────────────────────────────────────
        user_profile = None
        user = None
        if interview.user_id:
            user = session.get(User, interview.user_id)
        if not user and interview.user:
            user = interview.user

        if user:
            user_profile = {
                "full_name": user.full_name,
                "bio": user.bio,
                "current_role": user.current_role,
                "years_of_experience": user.years_of_experience,
                "education": user.education,
                "skills": user.skills,
                "linkedin_url": user.linkedin_url,
                "github_url": user.github_url,
                "portfolio_url": user.portfolio_url,
                "location": user.location,
            }
            logger.info(
                "Loaded user profile for interview: name=%s role=%s exp=%s skills=%s",
                user.full_name,
                user.current_role,
                user.years_of_experience,
                user.skills,
            )
        else:
            logger.warning("No user profile found for interview %s (user_id=%s)", interview_id, interview.user_id)

        config = interview.configuration
        if not config:
            config = InterviewConfiguration(interview_id=interview_id)
            session.add(config)
            session.commit()

        plan = {}
        if interview.interview_plan_json:
            try:
                plan = json.loads(interview.interview_plan_json)
            except json.JSONDecodeError:
                pass
        plan_inner = plan.get("interview_plan", {})
        topics = plan_inner.get("topics", ["General"])
        skills = plan_inner.get("skills_to_evaluate", topics + ["Communication"])

        # ── Resume data ───────────────────────────────────────────────────────
        resume_text = ""
        extracted_skills: list[str] = []
        has_resume = False

        if interview.resume:
            has_resume = True
            resume_text = interview.resume.raw_text or ""
            if interview.resume.extracted_json:
                try:
                    extracted = json.loads(interview.resume.extracted_json)
                    extracted_skills = (
                        extracted.get("skills", [])
                        or extracted.get("technologies", [])
                    )
                except json.JSONDecodeError:
                    pass

        # ── Job description data ──────────────────────────────────────────────
        job_text = ""
        job_required_skills: list[str] = []
        job_preferred_skills: list[str] = []
        job_responsibilities: list[str] = []
        has_job_description = False

        if interview.job_description:
            has_job_description = True
            job_text = interview.job_description.raw_text or ""
            if interview.job_description.extracted_json:
                try:
                    job_extracted = json.loads(interview.job_description.extracted_json)
                    job_required_skills = (
                        job_extracted.get("required_skills", [])
                        or job_extracted.get("important_technologies", [])
                    )
                    job_preferred_skills = job_extracted.get("preferred_skills", [])
                    job_responsibilities = job_extracted.get("responsibilities", [])
                except json.JSONDecodeError:
                    pass

        # ── Candidate name from profile or resume ───────────────────────────
        candidate_name = "there"  # Generic fallback for voice ("Hi there!")

        # First try user profile
        if user_profile and user_profile.get("full_name"):
            candidate_name = user_profile["full_name"]
        # Fallback to resume extraction
        elif interview.resume and interview.resume.extracted_json:
            try:
                extracted = json.loads(interview.resume.extracted_json)
                name = extracted.get("name", "") or ""
                if name.strip():
                    candidate_name = name.strip()
            except json.JSONDecodeError:
                pass

        system_prompt = _build_system_prompt(
            candidate_name=candidate_name,
            role=interview.target_role,
            experience_level=interview.experience_level.value,
            interview_type=interview.interview_type.value,
            difficulty=config.difficulty.value,
            interview_style=config.style.value,
            personality=config.style.value,
            resume_text=resume_text,
            job_text=job_text,
            topics=topics,
            skills_to_evaluate=skills,
            extracted_skills=extracted_skills,
            job_required_skills=job_required_skills,
            job_preferred_skills=job_preferred_skills,
            job_responsibilities=job_responsibilities,
            max_questions=config.num_questions,
            duration_minutes=config.duration_minutes,
            has_resume=has_resume,
            has_job_description=has_job_description,
            user_profile=user_profile,
        )
        llm_model = settings.llm_model
        llm_base_url = settings.llm_base_url or None
        llm_api_key = settings.llm_api_key or None

        if settings.llm_provider == "groq":
            if not llm_base_url:
                llm_base_url = "https://api.groq.com/openai/v1"
            if not llm_model or llm_model in ("groq/compound", "llama-3.3-70b-versatile"):
                llm_model = "openai/gpt-oss-120b"

        logger.info(f"Initializing LLM: provider={settings.llm_provider}, model={llm_model}, base_url={llm_base_url}")
        llm = openai_plugin.LLM(
            model=llm_model,
            base_url=llm_base_url,
            api_key=llm_api_key,
        )

        # Resolve TTS parameters
        if settings.tts_provider == "edge-tts":
            logger.info(f"Initializing TTS: provider=edge-tts, voice={config.voice}")
            tts = EdgeTTS(voice=config.voice)
        else:
            logger.info(f"Initializing TTS: provider={settings.tts_provider}, voice={config.voice}")
            tts = openai_plugin.TTS(
                voice=config.voice,
                base_url=settings.tts_base_url or None,
                api_key=settings.tts_api_key or None,
            )

        # Resolve STT parameters
        stt_base_url = settings.stt_base_url or None
        stt_api_key = settings.stt_api_key or None

        if settings.stt_provider == "groq":
            if not stt_base_url:
                stt_base_url = "https://api.groq.com/openai/v1"
            logger.info(f"Initializing STT: provider=groq, model={settings.stt_model}, base_url={stt_base_url}")
            stt_raw = openai_plugin.STT(
                model=settings.stt_model,
                base_url=stt_base_url,
                api_key=stt_api_key,
            )
            # Use StreamAdapter with VAD for proper turn detection
            stt = lk_stt.StreamAdapter(
                stt=stt_raw,
                vad=inference.VAD(model="silero"),
            )
        else:
            logger.info(f"Initializing STT: provider={settings.stt_provider}, model={settings.stt_model}")
            stt = openai_plugin.STT(
                model=settings.stt_model,
                base_url=stt_base_url,
                api_key=stt_api_key,
            )

        # Create agent with the full system prompt from the start
        logger.info("Building system prompt with profile: %s", user_profile is not None)
        session_agent = InterviewerAgent(instructions=system_prompt)

        # Log first 500 chars of system prompt to verify it's correct
        logger.info("System prompt preview: %s...", system_prompt[:500])

        agent_session = AgentSession(
            llm=llm,
            tts=tts,
            stt=stt,
            turn_handling={
                "endpointing": {"mode": "dynamic", "min_delay": 0.5, "max_delay": 1.5},
                "interruption": {"enabled": True, "min_duration": 0.4, "resume_false_interruption": True},
                "preemptive_generation": {"enabled": True, "preemptive_tts": True},
            },
        )

        question_count = 0
        current_topic_idx = 0
        current_question_id: UUID | None = None

        def handle_conversation_item(event):
            """Handle LiveKit conversation_item_added events"""
            nonlocal current_question_id, question_count, current_topic_idx
            try:
                item = event.item
                if not isinstance(item, ChatMessage):
                    return

                # Get text content from the chat message
                text = item.text_content
                if not text or not text.strip():
                    return

                speaker_role = item.role
                logger.info(f"Conversation item: role={speaker_role}, text_length={len(text)}")

                if speaker_role == "assistant":
                    # AI (interviewer) message
                    _save_transcript_sync(engine, interview_id, Speaker.ai, text)

                    # This is a question from the AI
                    question_count += 1
                    if question_count > 1 and question_count % 2 == 1:
                        current_topic_idx = min(current_topic_idx + 1, len(topics) - 1)

                    topic = topics[current_topic_idx] if current_topic_idx < len(topics) else "General"
                    current_question_id = _save_question_sync(engine, interview_id, question_count, text, topic, config.difficulty.value)

                elif speaker_role == "user":
                    # User (candidate) message
                    _save_transcript_sync(engine, interview_id, Speaker.candidate, text)

                    # Save as answer to current question if exists
                    if current_question_id:
                        _save_answer_sync(engine, current_question_id, text)

            except Exception as e:
                logger.error(f"Error handling conversation item: {e}", exc_info=True)

        # Register event handler for conversation items
        agent_session.on("conversation_item_added", handle_conversation_item)

        # Also handle user_input_transcribed events for logging/real-time processing
        def handle_transcription(event):
            """Handle user transcription events"""
            nonlocal current_question_id, question_count, current_topic_idx
            try:
                if hasattr(event, 'transcript') and event.transcript:
                    transcript = event.transcript
                    if event.is_final:
                        # User finished speaking
                        logger.info(f"User final transcript: {transcript[:100]}...")
            except Exception as e:
                logger.error(f"Error handling transcription: %e", e)

        agent_session.on("user_input_transcribed", handle_transcription)

        # Start the agent session - this enables automatic turn-taking conversation
        await agent_session.start(agent=session_agent, room=ctx.room)

        logger.info("Agent session started. Interview will run for %d minutes.", config.duration_minutes)

        # Build a personalized opening greeting
        greeting = f"Hi {candidate_name}! Great to meet you."

        # Add context-specific opening based on what we know
        if user_profile and user_profile.get("current_role"):
            greeting += f" I see you're currently working as a {user_profile['current_role']}"
            if user_profile.get("years_of_experience"):
                greeting += f" with {user_profile['years_of_experience']} years of experience"
            greeting += ". "
        elif resume_text and "experience" in resume_text.lower()[:500]:
            greeting += " I've reviewed your resume. "

        # Add what we'll cover
        greeting += f"Today we'll be discussing your background for the {interview.target_role} role"
        if topics and len(topics) > 0:
            greeting += f", focusing on {topics[0]}"
            if len(topics) > 1:
                greeting += f" and {topics[1]}"
        greeting += ". Let's dive right in. "

        # Ask opening question based on profile
        if user_profile and user_profile.get("current_role"):
            greeting += f"Tell me about your current role and what you're working on day-to-day."
        else:
            greeting += "Could you start by walking me through your background and recent experience?"

        logger.info("Sending opening greeting: %s", greeting[:200])

        # Speak the opening greeting immediately
        await agent_session.say(
            greeting,
            allow_interruptions=True,
            add_to_chat_ctx=True
        )

        logger.info("Opening greeting sent successfully")

        # Keep the interview running for the specified duration
        # The agent will automatically listen, respond, and engage in conversation
        await asyncio.sleep(config.duration_minutes * 60)

        # End the interview
        wrap_text = (
            "We've covered all the planned topics. Thank you for your time. "
            "The interview is now complete."
        )
        await agent_session.say(wrap_text, allow_interruptions=False, add_to_chat_ctx=True)

        # Save wrap-up message
        _save_transcript_sync(engine, interview_id, Speaker.ai, wrap_text)

        # Update interview status
        with SQLSession(engine) as s:
            interview_record = s.get(Interview, interview_id)
            if interview_record:
                interview_record.status = InterviewStatus.completed
                interview_record.completed_at = datetime.now(timezone.utc)
                s.add(interview_record)
                s.commit()

        await agent_session.close()

    logger.info("Interview %s completed", interview_id)


async def _save_transcript_in_session(interview_id: UUID, speaker: Speaker, text: str):
    from sqlmodel import Session as SQLSession
    engine = get_engine()
    with SQLSession(engine) as session:
        msg = TranscriptMessage(interview_id=interview_id, speaker=speaker, text=text)
        session.add(msg)
        session.commit()


async def entrypoint(ctx: JobContext):
    interview_id_str = ctx.room.name.replace("interview-", "")
    try:
        interview_id = UUID(interview_id_str)
    except ValueError:
        logger.error("Invalid interview ID in room name: %s", ctx.room.name)
        return

    await ctx.connect()
    await _run_interview(ctx, interview_id)


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
