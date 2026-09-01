"""Post-interview evaluator agent — generates structured scoring and reports."""

import json
import logging
from uuid import UUID

from sqlmodel import Session, select

from app.models import (
    Interview,
    InterviewAnswer,
    InterviewEvaluation,
    InterviewQuestion,
    InterviewReport,
    InterviewStatus,
    Speaker,
    TopicScore,
    TranscriptMessage,
)
from app.providers.factory import get_llm_provider

logger = logging.getLogger("evaluator")

EVALUATION_SCHEMA = {
    "overall_score": "number 0-100",
    "technical_score": "number 0-100",
    "communication_score": "number 0-100",
    "problem_solving_score": "number 0-100",
    "relevance_score": "number 0-100",
    "confidence_score": "number 0-100",
    "depth_score": "number 0-100",
    "strengths": ["string"],
    "weaknesses": ["string"],
    "recommendations": ["string"],
    "topic_scores": [{"topic": "string", "score": "number 0-100"}],
    "final_assessment": "string",
    "question_analysis": [
        {
            "question": "string",
            "answer": "string",
            "score": "number 0-10",
            "what_went_well": "string",
            "what_to_improve": "string",
            "ideal_answer_characteristics": "string",
        }
    ],
}


def _build_evaluation_prompt(
    interview: Interview,
    transcript_messages: list[TranscriptMessage],
    questions: list[InterviewQuestion],
    answers_map: dict[str, list[InterviewAnswer]],
    plan: dict,
) -> list[dict[str, str]]:
    transcript_text = ""
    for msg in transcript_messages:
        speaker_label = "AI Interviewer" if msg.speaker == Speaker.ai else "Candidate"
        transcript_text += f"{speaker_label}: {msg.text}\n\n"

    qa_pairs = ""
    for q in questions:
        q_answers = answers_map.get(str(q.id), [])
        answer_text = q_answers[0].transcript if q_answers else "(no recorded answer)"
        qa_pairs += f"Question ({q.topic or 'General'}): {q.text}\n"
        qa_pairs += f"Answer: {answer_text}\n\n"

    resume_text = ""
    if interview.resume:
        resume_text = interview.resume.raw_text[:2000]
    job_text = ""
    if interview.job_description:
        job_text = interview.job_description.raw_text[:2000]

    topics = plan.get("interview_plan", {}).get("topics", [])

    system_msg = """You are an expert interview evaluator. Analyze the interview transcript and produce a structured JSON evaluation.

CRITICAL SCORING GUIDELINES:
- Use the FULL 0-100 scale. Most scores should fall between 40-90.
- Score 90-100: Exceptional, demonstrates expert-level mastery
- Score 75-89: Strong performance, solid understanding with good examples
- Score 60-74: Adequate, shows basic competency but lacking depth
- Score 40-59: Weak, significant gaps or unclear explanations
- Score 0-39: Poor, fundamental misunderstandings or no meaningful answer

EVALUATION CRITERIA:
1. Technical Score (0-100):
   - Accuracy of technical concepts
   - Use of correct terminology
   - Understanding of underlying principles
   - Ability to explain complex topics

2. Communication Score (0-100):
   - Clarity and structure of explanations
   - Ability to articulate thoughts coherently
   - Use of examples and analogies
   - Listening and responsiveness

3. Problem Solving Score (0-100):
   - Analytical approach to questions
   - Creativity in solutions
   - Ability to break down complex problems
   - Logical reasoning

4. Relevance Score (0-100):
   - How directly answers address questions
   - Staying on topic
   - Connecting answers to job requirements
   - Practical applicability

5. Confidence Score (0-100):
   - Decisiveness in responses
   - Handling uncertainty appropriately
   - Voice clarity and pace (if apparent)
   - Professional demeanor

6. Depth Score (0-100):
   - Going beyond surface-level answers
   - Providing real-world examples
   - Discussing trade-offs and alternatives
   - Demonstrating hands-on experience

You MUST respond with valid JSON matching this exact schema:
{
  "overall_score": <number 0-100>,
  "technical_score": <number 0-100>,
  "communication_score": <number 0-100>,
  "problem_solving_score": <number 0-100>,
  "relevance_score": <number 0-100>,
  "confidence_score": <number 0-100>,
  "depth_score": <number 0-100>,
  "strengths": [<string>, ...],
  "weaknesses": [<string>, ...],
  "recommendations": [<string>, ...],
  "topic_scores": [{"topic": "<string>", "score": <number 0-100>}, ...],
  "final_assessment": "<string>",
  "question_analysis": [
    {
      "question": "<string>",
      "answer": "<string>",
      "score": <number 0-10>,
      "what_went_well": "<string>",
      "what_to_improve": "<string>",
      "ideal_answer_characteristics": "<string>"
    }
  ]
}

Be rigorous and discriminating. DO NOT default to 50 or midpoint scores. Base every score on actual evidence from the transcript.
Provide at least 3 specific strengths, 3 weaknesses, and 3 actionable recommendations.
"""

    user_msg = f"""Interview Details:
- Target role: {interview.target_role}
- Experience level: {interview.experience_level.value}
- Interview type: {interview.interview_type.value}
- Topics covered: {", ".join(topics)}

Resume excerpt:
{resume_text[:1500] if resume_text else "(No resume provided)"}

Job description excerpt:
{job_text[:1500] if job_text else "(No job description provided)"}

Questions and Answers (Structured):
{qa_pairs}

Full Conversation Transcript:
{transcript_text[:8000]}

EVALUATION INSTRUCTIONS:
1. Read through the entire transcript carefully
2. Assess each dimension (technical, communication, problem solving, relevance, confidence, depth) independently
3. For each topic covered, assign a specific score based on the candidate's performance on that topic
4. Provide at least 3 concrete strengths with specific examples from the transcript
5. Provide at least 3 concrete weaknesses with specific examples from the transcript
6. Provide at least 3 actionable, specific recommendations for improvement
7. For each question, analyze what went well and what could improve
8. Use the full 0-100 score range - DO NOT default to 50 or middle values
9. Overall score should reflect a weighted average of all dimensions

Please produce the complete evaluation JSON now."""

    return [
        {"role": "system", "content": system_msg},
        {"role": "user", "content": user_msg},
    ]


async def evaluate_interview(session: Session, interview_id: UUID) -> dict:
    interview = session.get(Interview, interview_id)
    if not interview:
        raise ValueError(f"Interview {interview_id} not found")

    # Check if evaluation already exists - if so, skip to avoid duplicate key error
    existing_evaluation = session.exec(
        select(InterviewEvaluation).where(InterviewEvaluation.interview_id == interview_id)
    ).first()
    if existing_evaluation:
        logger.info("Evaluation already exists for interview %s, skipping", interview_id)
        return {
            "evaluation": {
                "overall_score": existing_evaluation.overall_score,
                "technical_score": existing_evaluation.technical_score,
                "communication_score": existing_evaluation.communication_score,
                "problem_solving_score": existing_evaluation.problem_solving_score,
                "relevance_score": existing_evaluation.relevance_score,
                "confidence_score": existing_evaluation.confidence_score,
                "depth_score": existing_evaluation.depth_score,
                "final_assessment": existing_evaluation.final_assessment,
            },
            "topic_scores": [],
            "report": {"strengths": [], "weaknesses": [], "recommendations": [], "question_analysis": []},
        }

    interview.status = InterviewStatus.evaluating
    session.add(interview)
    session.commit()

    transcript_messages = list(
        session.exec(
            select(TranscriptMessage)
            .where(TranscriptMessage.interview_id == interview_id)
            .order_by(TranscriptMessage.created_at)
        ).all()
    )

    questions = list(
        session.exec(
            select(InterviewQuestion)
            .where(InterviewQuestion.interview_id == interview_id)
            .order_by(InterviewQuestion.order_index)
        ).all()
    )

    answers_map: dict[str, list[InterviewAnswer]] = {}
    for q in questions:
        answers = list(
            session.exec(
                select(InterviewAnswer).where(InterviewAnswer.question_id == q.id)
            ).all()
        )
        answers_map[str(q.id)] = answers

    plan = {}
    if interview.interview_plan_json:
        try:
            plan = json.loads(interview.interview_plan_json)
        except json.JSONDecodeError:
            pass

    messages = _build_evaluation_prompt(interview, transcript_messages, questions, answers_map, plan)

    llm = get_llm_provider()
    try:
        logger.info("Starting LLM evaluation for interview %s", interview_id)
        result = await llm.generate_json(messages, EVALUATION_SCHEMA)
        logger.info("LLM evaluation successful for interview %s. Overall score: %s", interview_id, result.get("overall_score"))
    except Exception as e:
        logger.exception("LLM evaluation failed for interview %s: %s", interview_id, e)
        logger.error("First 500 chars of transcript: %s", transcript_text[:500] if transcript_text else "(empty)")
        logger.error("Number of questions: %d", len(questions))
        result = {
            "overall_score": 50,
            "technical_score": 50,
            "communication_score": 50,
            "problem_solving_score": 50,
            "relevance_score": 50,
            "confidence_score": 50,
            "depth_score": 50,
            "strengths": ["Participated in the interview"],
            "weaknesses": ["Evaluation was generated with fallback values due to LLM error"],
            "recommendations": [
                "Check backend logs for LLM evaluation errors",
                "Verify LLM_API_KEY and LLM_PROVIDER are configured correctly",
                "Ensure the LLM service is accessible"
            ],
            "topic_scores": [],
            "final_assessment": f"Automated evaluation could not be completed due to error: {str(e)[:200]}",
            "question_analysis": [],
        }

    evaluation = InterviewEvaluation(
        interview_id=interview_id,
        overall_score=result.get("overall_score", 50),
        technical_score=result.get("technical_score", 50),
        communication_score=result.get("communication_score", 50),
        problem_solving_score=result.get("problem_solving_score", 50),
        relevance_score=result.get("relevance_score", 50),
        confidence_score=result.get("confidence_score", 50),
        depth_score=result.get("depth_score", 50),
        final_assessment=result.get("final_assessment", ""),
    )
    session.add(evaluation)
    session.flush()

    for ts in result.get("topic_scores", []):
        topic_score = TopicScore(
            evaluation_id=evaluation.id,
            topic=ts.get("topic", "General"),
            score=ts.get("score", 50),
        )
        session.add(topic_score)

    report = InterviewReport(
        interview_id=interview_id,
        strengths_json=json.dumps(result.get("strengths", [])),
        weaknesses_json=json.dumps(result.get("weaknesses", [])),
        recommendations_json=json.dumps(result.get("recommendations", [])),
        question_analysis_json=json.dumps(result.get("question_analysis", [])),
    )
    session.add(report)

    interview.status = InterviewStatus.completed
    if interview.completed_at is None:
        from datetime import datetime, timezone
        interview.completed_at = datetime.now(timezone.utc)
    session.add(interview)
    session.commit()

    return {
        "evaluation": {
            "overall_score": evaluation.overall_score,
            "technical_score": evaluation.technical_score,
            "communication_score": evaluation.communication_score,
            "problem_solving_score": evaluation.problem_solving_score,
            "relevance_score": evaluation.relevance_score,
            "confidence_score": evaluation.confidence_score,
            "depth_score": evaluation.depth_score,
            "final_assessment": evaluation.final_assessment,
        },
        "topic_scores": [{"topic": ts.topic, "score": ts.score} for ts in
                         session.exec(select(TopicScore).where(TopicScore.evaluation_id == evaluation.id)).all()],
        "report": {
            "strengths": result.get("strengths", []),
            "weaknesses": result.get("weaknesses", []),
            "recommendations": result.get("recommendations", []),
            "question_analysis": result.get("question_analysis", []),
        },
    }
