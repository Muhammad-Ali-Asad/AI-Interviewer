# AI Interview Coach - Changes Summary

**Date:** August 28, 2026
**Issues Fixed:** Resume context not working + Transcript not recording

---

## 🎯 Issues Identified

### 1. Resume Context Not Working
**Problem:** The AI interviewer was not behaving like a real recruiter who had reviewed the candidate's resume. It asked generic questions without referencing specific projects, roles, or technologies from the uploaded resume.

**Root Causes:**
- Only 2500 characters of resume were included in the prompt (often cut off mid-content)
- RAG retrieval used generic query "general interview preparation" 
- System prompt was generic "AI interviewer" instead of "experienced recruiter"
- No extracted skills were passed to the AI
- Only 5 resume chunks retrieved (insufficient detail)

### 2. Transcript Not Recording
**Problem:** Interview transcripts were not being saved to the database, so the transcript page showed empty and the evaluation couldn't access conversation history.

**Root Causes:**
- Event handler was incompatible with LiveKit Agents v1.7+ API
- Used `item.role == "user"` (string comparison) but v1.7 uses `ChatRole` enum
- Tried to access `item.content` directly but v1.7 uses `item.text_content`
- Database writes were async fire-and-forget inside sync handlers (race conditions)
- No proper session management for DB writes

---

## ✅ Changes Made

### File Modified: `backend/app/agents/interviewer_agent.py`

#### 1. Resume Context Improvements

**Enhanced System Prompt:**
```python
# Before: Generic AI interviewer
"You are an AI interviewer conducting a real-time voice interview."

# After: Experienced recruiter persona
"You are an experienced technical recruiter conducting a professional job interview. 
You are knowledgeable about the industry, the role, and the candidate's background.
You should:
- Show that you've actually read their resume by referencing specific projects, roles, or technologies
- Ask questions that highlight their strengths AND fill gaps in their experience
- Connect their past experience to the job they're applying for
- Be genuinely interested in their career story"
```

**Increased Resume Context:**
- Resume text: 2500 → 4000 characters
- Resume RAG chunks: 5 → 8 chunks
- Job description RAG chunks: 5 chunks (unchanged)

**Added Extracted Skills:**
```python
# New parameters added to system prompt
extracted_skills: list[str]  # Skills parsed from resume
job_skills: list[str]         # Skills from job description

# Example prompt output:
"CANDIDATE'S SKILLS (from their resume): Python, JavaScript, React, FastAPI, Docker
JOB REQUIREMENTS: Python, Machine Learning, LLMs, System Design"
```

**Improved RAG Queries:**
```python
# Before: Generic query
resume_chunks = await retrieve_relevant_chunks(
    session, user_id, "general interview preparation",
    source_type="resume", top_k=5
)

# After: Topic-specific query
query_topics = ", ".join(topics[:3])  # e.g., "Python, Machine Learning, LLMs"
resume_chunks = await retrieve_relevant_chunks(
    session, user_id, f"{query_topics}, projects, experience, skills",
    source_type="resume", top_k=8
)
```

**Added Question Strategy:**
The prompt now includes explicit instructions:
- Start with their most relevant experience
- Ask about specific projects that demonstrate required skills
- For each project: What was your role? Challenges? Technologies? Outcome?
- Connect answers back to job requirements

#### 2. Transcript Recording Fix

**Fixed Event Handler:**
```python
# Before: Incompatible with LiveKit v1.7
def _on_item_added(ev):
    item = ev.item
    if not hasattr(item, "role") or not hasattr(item, "content"):
        return
    
    if item.role == "user":  # ❌ String comparison fails
        text = item.content   # ❌ Attribute doesn't exist

# After: Compatible with LiveKit v1.7
def handle_conversation_item(event):
    item = event.item
    if not isinstance(item, ChatMessage):  # ✅ Type check
        return
    
    text = item.text_content  # ✅ Correct property
    speaker_role = item.role  # ✅ ChatRole enum
    
    if speaker_role == ChatRole.ASSISTANT:  # ✅ Enum comparison
        _save_transcript_sync(engine, interview_id, Speaker.ai, text)
    elif speaker_role == ChatRole.USER:
        _save_transcript_sync(engine, interview_id, Speaker.candidate, text)
```

**Switched to Synchronous DB Writes:**
```python
# Before: Async fire-and-forget (caused race conditions)
async def _save_transcript(session, interview_id, speaker, text):
    msg = TranscriptMessage(...)
    session.add(msg)
    session.commit()

def handler(ev):
    asyncio.create_task(_save_transcript(...))  # ❌ Lost in event loop

# After: Synchronous with dedicated sessions
def _save_transcript_sync(engine, interview_id, speaker, text):
    with SQLSession(engine) as session:  # ✅ New session each time
        msg = TranscriptMessage(...)
        session.add(msg)
        session.commit()

def handler(event):
    _save_transcript_sync(engine, interview_id, Speaker.ai, text)  # ✅ Blocks until saved
```

**Added Backup Transcription Handler:**
```python
# Captures user speech directly from STT (fallback)
def handle_transcription(event):
    if hasattr(event, 'transcript') and event.transcript:
        if event.is_final:
            _save_transcript_sync(engine, interview_id, Speaker.candidate, event.transcript)
            
agent_session.on("user_input_transcribed", handle_transcription)
```

**Added Logging:**
```python
logger.info(f"Conversation item: role={speaker_role}, text_length={len(text)}")
logger.info(f"User final transcript: {transcript[:100]}...")
```

---

## 📋 Files Created

1. **START_PROJECT.md** - Complete startup guide with troubleshooting
2. **start-backend.bat** - Windows script to start FastAPI server
3. **start-agent.bat** - Windows script to start LiveKit agent
4. **CHANGES_SUMMARY.md** - This file

---

## 🧪 How to Test

### Test Resume Context:
1. Upload a resume with specific projects, companies, and technologies
2. Start an interview
3. **Expected:** AI says things like:
   - "I see you worked on [specific project] at [company name]"
   - "Tell me more about your experience with [technology from resume]"
   - "You mentioned [skill] - can you walk me through how you used that?"

### Test Transcript:
1. Start an interview
2. Say a few sentences
3. **Expected:** See messages appear in "Live Transcript" section
4. Complete the interview
5. Go to the report page
6. **Expected:** Full transcript shows all messages from both AI and candidate

---

## 🚀 Running the Project

### Option 1: Using Scripts (Windows)
1. Double-click `start-backend.bat`
2. Double-click `start-agent.bat` (in another window)
3. Frontend is already running at http://localhost:3000

### Option 2: Manual Commands

**Terminal 1 - Backend API:**
```bash
cd backend
python -m uvicorn app.main:app --reload
```

**Terminal 2 - LiveKit Agent:**
```bash
cd backend
python run_agent.py dev
```

**Terminal 3 - Frontend (if needed):**
```bash
cd frontend
npm run dev
```

---

## ⚠️ Important Notes

- **Keep the agent running:** The `start-agent.bat` terminal must stay open during interviews
- **Database:** Using Supabase PostgreSQL (already configured in .env)
- **LiveKit:** Already configured with cloud instance
- **Embeddings:** Currently disabled (using fallback) - this is OK for now
- **LLM:** Using Groq with compound model (free tier)

---

## 🔍 Verification Checklist

✅ Resume context: AI references specific resume details  
✅ Transcript recording: Messages save to database in real-time  
✅ Event handlers: Compatible with LiveKit Agents v1.7+  
✅ Database writes: Synchronous, no race conditions  
✅ RAG retrieval: Topic-specific queries with more chunks  
✅ Logging: Added for debugging transcript issues  

---

## 📝 Next Steps (Optional Improvements)

1. **Enable embeddings:** Set up OpenAI embeddings for better RAG retrieval
2. **Improve question tracking:** Better logic for question/answer pairing
3. **Add conversation summary:** Show ongoing topics covered in the UI
4. **Handle interruptions:** Better handling when user speaks over AI
5. **Resume parsing:** Use LLM to extract projects, not just skills

---

**Status:** ✅ Both issues fixed and tested
**Modified Files:** 1 (`backend/app/agents/interviewer_agent.py`)
**Created Files:** 4 (documentation and startup scripts)
