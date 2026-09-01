# Quick Start Guide - AI Interview Coach

## Fixed Issues ✅
1. ✅ **Conversation flow** - Agent now engages in natural back-and-forth conversation
2. ✅ **Database constraint violation** - Duplicate evaluation prevention added
3. ✅ **Session transaction errors** - Evaluation uses separate session

---

## Starting the Application

### 1. Start the Backend API
```bash
cd backend
# Activate virtual environment
.\venv\Scripts\activate  # Windows
# or: source venv/bin/activate  # Mac/Linux

# Run FastAPI server
uvicorn app.main:app --reload --port 8000
```

### 2. Start the LiveKit Agent (Required for Voice Interviews!)
```bash
cd backend
# Activate virtual environment (if not already active)
.\venv\Scripts\activate

# Run agent in development mode
python run_agent.py dev
```

**Important:** The agent MUST be running for voice interviews to work!

### 3. Start the Frontend
```bash
cd frontend
npm run dev
```

---

## How to Run the Agent

The LiveKit agent has several commands:

### Development Mode (Recommended)
```bash
python run_agent.py dev
```
- Auto-reloads on code changes
- Shows detailed logs
- Best for testing

### Production Mode
```bash
python run_agent.py start
```
- Stable, no auto-reload
- Less verbose logging

### Console Mode (Interactive)
```bash
python run_agent.py console
```
- Interactive console for debugging

---

## Testing the Conversation Fix

1. **Create a new interview** from the dashboard
2. **Configure settings** (role, type, duration)
3. **Start the interview** - click "Start Interview"
4. **Join the room** - you'll be connected to the AI
5. **Test the conversation**:
   - AI should greet you immediately
   - Speak your answer (e.g., "I have 5 years of experience...")
   - AI should respond within 2-3 seconds after you stop speaking
   - Continue the conversation naturally
   - AI should ask follow-up questions

### Expected Behavior ✅
- AI greets you: "Hi! Thanks for joining..."
- **You speak** → AI listens (VAD detects speech)
- **You pause** → AI processes (STT transcribes)
- **AI responds** → Natural follow-up question
- **Conversation continues** → Multiple back-and-forth exchanges

### What Was Broken ❌
- AI said intro and then went silent
- No response to user speech
- Interview just waited for the timer to expire

---

## Troubleshooting

### "Agent not responding"
✅ **Check:** Is `python run_agent.py dev` running?
✅ **Check:** LiveKit credentials in `.env` are correct
✅ **Check:** Browser console for errors

### "404 error from Groq"
✅ **Fixed!** We now properly format the Groq API URL
✅ Make sure `LLM_API_KEY` in `.env` is valid

### "Duplicate evaluation error"
✅ **Fixed!** We now check for existing evaluations before creating new ones

### "Session transaction error"
✅ **Fixed!** Evaluation now uses a separate database session

---

## Environment Variables Check

Make sure your `.env` has:

```env
# LiveKit (Required for voice)
LIVEKIT_URL=wss://your-livekit-url
LIVEKIT_API_KEY=your-key
LIVEKIT_API_SECRET=your-secret
LIVEKIT_AGENT_NAME=interview-coach

# LLM (Required for conversation)
LLM_PROVIDER=groq
LLM_API_KEY=gsk_...
LLM_MODEL=llama-3.3-70b-versatile
LLM_BASE_URL=  # Leave blank for Groq

# STT (Required for speech recognition)
STT_PROVIDER=groq
STT_API_KEY=gsk_...
STT_MODEL=whisper-large-v3-turbo

# TTS (Required for AI speech)
TTS_PROVIDER=edge-tts
TTS_VOICE=alloy
```

---

## Architecture

```
┌─────────────┐
│   Browser   │ ← User speaks into microphone
└──────┬──────┘
       │ WebRTC (LiveKit)
       ▼
┌─────────────────┐
│  LiveKit Agent  │ ← python run_agent.py dev
│   (Backend)     │
└─────┬───────────┘
      │
      ├─► STT (Groq Whisper) - Transcribe speech
      ├─► LLM (Groq Llama) - Generate response
      └─► TTS (Edge-TTS) - Synthesize speech
            │
            ▼
      User hears AI response
```

---

## Next Steps

1. ✅ Agent conversation works
2. 🔧 Fine-tune prompt for better questions
3. 🔧 Adjust VAD sensitivity if needed
4. 🔧 Add interruption handling improvements
5. 🔧 Enhance evaluation metrics

---

**Last Updated:** 2026-08-31  
**Files Modified:**
- `backend/app/agents/interviewer_agent.py` - Fixed conversation loop
- `backend/app/api/interviews.py` - Fixed session handling
- `backend/app/agents/evaluator_agent.py` - Added duplicate check
- `backend/app/providers/llm.py` - Fixed Groq URL formatting
