# AI Interview Coach - Quick Start Guide

## Prerequisites
- Python 3.10+ installed
- Node.js 18+ installed
- Database is already configured (Supabase)
- LiveKit and API keys are set in `.env`

## Step 1: Start the Backend API

Open a terminal in the `backend` folder:

```bash
cd backend
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
```

**Test it:** Open http://localhost:8000/health in your browser - you should see `{"status":"ok"}`

## Step 2: Start the LiveKit Agent

Open **another terminal** in the `backend` folder:

```bash
cd backend
python run_agent.py dev
```

You should see:
```
INFO:     Started worker process
INFO:     Connecting to LiveKit server...
INFO:     Worker connected and ready
```

⚠️ **Important:** Keep this running! This is what handles the voice interview.

## Step 3: Start the Frontend

The frontend is **already running** on http://localhost:3000 (you showed it in your last message).

If you need to start it again:

```bash
cd frontend
npm run dev
```

## Step 4: Test the Interview

1. **Open your browser:** http://localhost:3000
2. **Sign up or use Demo:** Click "View Demo" for quick access
3. **Create an interview:**
   - Go to "New Interview"
   - Upload a resume (PDF or DOCX)
   - Paste a job description
   - Configure settings
   - Click "Create interview"
4. **Start the interview:**
   - Click "Start Interview"
   - Allow microphone access
   - Talk naturally with the AI

## Verify the Fixes

### Resume Context Test:
- The AI should mention specific things from your resume
- Example: "I see you worked on [project name] at [company]..."
- The AI should ask about technologies you listed

### Transcript Test:
- Watch the "Live Transcript" section during the interview
- It should show both AI and your messages in real-time
- After completing, go to the report page and verify the full transcript is there

## Troubleshooting

### Backend won't start:
```bash
cd backend
pip install -r requirements.txt --break-system-packages
python -m uvicorn app.main:app --reload
```

### LiveKit Agent won't start:
```bash
cd backend
python run_agent.py dev
```
Check that `.env` has valid `LIVEKIT_*` credentials.

### Transcript not saving:
- Check the terminal running `run_agent.py` for logs like:
  ```
  INFO:     Conversation item: role=ASSISTANT, text_length=150
  INFO:     User final transcript: Tell me about...
  ```
- If you see these logs but no transcript in the UI, check the database connection.

### Resume context not working:
- Make sure you uploaded a resume with actual content (not empty)
- Check backend logs for RAG retrieval messages
- The AI prompt now includes 4000 chars of resume + 8 RAG chunks

## Current Configuration

✅ Database: Supabase (PostgreSQL)  
✅ LiveKit: voice-agent-y6oepglk.livekit.cloud  
✅ LLM: Groq (compound model)  
✅ STT: Groq Whisper  
✅ TTS: Edge-TTS (free, no API key needed)  
✅ Embeddings: Disabled (fallback mode)

## Need Help?

If something isn't working, share:
1. Which step failed
2. Error messages from the terminal
3. Browser console errors (F12 → Console tab)
