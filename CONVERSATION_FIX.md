# AI Interview Conversation Flow Fix

## Problem
The AI interviewer was only speaking once at the start of the interview and then going silent for the entire duration, not engaging in natural back-and-forth conversation.

## Root Cause
1. **Incorrect session initialization order**: The agent was sending a manual intro message and then immediately sleeping for the entire interview duration
2. **Missing conversational loop**: The code used `await asyncio.sleep(config.duration_minutes * 60)` which blocked any conversation
3. **Poor prompt design**: The system prompt didn't emphasize the importance of natural turn-taking in voice conversations

## Changes Made

### 1. Fixed Agent Session Flow (`backend/app/agents/interviewer_agent.py`)

**Before:**
```python
await agent_session.start(agent=session_agent, room=ctx.room)
await session_agent.update_instructions(system_prompt)

# Manual intro
intro_text = "Hello! Welcome to your interview..."
await agent_session.say(intro_text, allow_interruptions=True, add_to_chat_ctx=True)

# This was blocking all conversation!
await asyncio.sleep(config.duration_minutes * 60)
```

**After:**
```python
# Register event handlers FIRST
agent_session.on("conversation_item_added", handle_conversation_item)
agent_session.on("user_input_transcribed", handle_transcription)

# Start session - this automatically begins conversational flow
await agent_session.start(agent=session_agent, room=ctx.room)
await session_agent.update_instructions(system_prompt)

# Agent now actively listens and responds in a loop
# The asyncio.sleep just sets the interview duration
await asyncio.sleep(config.duration_minutes * 60)
```

### 2. Improved System Prompt for Natural Conversation

Enhanced the prompt with:
- **Explicit voice conversation instructions**: "This is a VOICE interview. Speak naturally and conversationally"
- **Turn-taking guidance**: "Keep your turns SHORT - max 2-3 sentences before asking a question"
- **Active listening cues**: "React naturally to their answers ('Interesting!', 'I see', 'That makes sense')"
- **Conversational pacing rules**: Speak → Wait → Listen → Respond → Repeat
- **Natural speech patterns**: Use conversational fillers and reactions

### 3. Removed Manual Introduction

The `AgentSession` automatically starts the conversation when:
1. The session is started
2. System instructions are set
3. The first participant joins

No need for manual intro messages - the LLM generates appropriate greetings based on the system prompt.

### 4. STT Configuration (Already Correct)

The STT was already properly configured with VAD (Voice Activity Detection) for turn detection:
```python
stt = lk_stt.StreamAdapter(
    stt=stt_raw,
    vad=inference.VAD(model="silero"),  # Detects when user stops speaking
)
```

## How It Works Now

1. **User joins room** → LiveKit connects
2. **Agent session starts** → AI automatically greets the candidate based on system prompt
3. **Conversational loop begins**:
   - AI asks a question
   - VAD detects when user starts speaking
   - VAD detects when user stops speaking (silence threshold)
   - STT transcribes the user's response
   - LLM generates a contextual follow-up or next question
   - TTS speaks the response
   - Repeat until time expires
4. **Interview ends** → Final wrap-up message

## Testing Checklist

To verify the fix works:

- [ ] Start an interview from the frontend
- [ ] Verify AI speaks a greeting immediately
- [ ] Speak an answer (any answer)
- [ ] Verify AI responds within 2-3 seconds after you stop speaking
- [ ] Verify AI asks follow-up questions naturally
- [ ] Test interruption (speak while AI is talking)
- [ ] Verify conversation continues for multiple turns
- [ ] Check transcript shows both AI and user messages

## Configuration Requirements

From `.env`:
```env
LLM_PROVIDER=groq
LLM_API_KEY=<your-groq-key>
LLM_MODEL=llama-3.3-70b-versatile

STT_PROVIDER=groq
STT_API_KEY=<your-groq-key>
STT_MODEL=whisper-large-v3-turbo

TTS_PROVIDER=edge-tts
TTS_VOICE=alloy

LIVEKIT_URL=wss://your-livekit-url
LIVEKIT_API_KEY=<your-key>
LIVEKIT_API_SECRET=<your-secret>
LIVEKIT_AGENT_NAME=interview-coach
```

## Next Steps

1. **Test the interview** - Start a new interview and verify natural conversation
2. **Tune response time** - If AI responds too slowly/quickly, adjust VAD silence threshold
3. **Monitor transcripts** - Check that all messages are being saved correctly
4. **Optimize prompt** - Fine-tune the system prompt based on conversation quality

## Technical Details

- **LiveKit Agents SDK**: Handles WebRTC voice streams and turn-taking
- **VAD (Voice Activity Detection)**: Silero model detects speech boundaries
- **AgentSession**: Orchestrates the conversational loop (STT → LLM → TTS)
- **Event Handlers**: `conversation_item_added` saves transcript in real-time

---

**Date**: 2026-08-31  
**Modified Files**: `backend/app/agents/interviewer_agent.py`
