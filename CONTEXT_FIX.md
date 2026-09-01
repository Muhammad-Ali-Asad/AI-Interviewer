# AI Interviewer Context Injection Fix

## Problem
The AI interviewer did not have adequate context about:
1. Target Role & Domain
2. Experience Level (Entry / Junior / Mid / Senior / Lead)
3. Interview Type (Technical / Behavioral / System Design / HR / Coding / Sales / Custom)
4. Interview Style / Personality (Professional / Friendly / Strict / Technical)
5. Difficulty (Easy / Medium / Hard / Adaptive)
6. Uploaded Resume / CV text (was truncated to only 1000 characters)
7. Job Description text & required skills (was truncated to only 800 characters)
8. Context was being lost mid-interview because chat history was aggressively trimmed to only 4 messages

## Changes Made

### 1. Rich Prompt Injection (`backend/app/agents/interviewer_agent.py`)
Now injects the **complete context** from the creation form:

| Field | How It's Used |
|---|---|
| **Target Role** | Injected in setup + used for domain-specific questions |
| **Experience Level** | Informs question depth and complexity expectations |
| **Interview Type** | Custom guidelines (e.g. STAR method for behavioral, scalability for system design) |
| **Interview Style** | Sets the interviewer persona tone (Professional, Friendly, Strict, Technical) |
| **Difficulty** | Guidance on question complexity and adaptive difficulty handling |
| **Resume / CV** | Up to **6,000 characters** of the candidate's actual resume/CV text |
| **Job Description** | Up to **4,000 characters** of the JD text + required/preferred skills + responsibilities |
| **Planned Topics** | Injected list of topics from interview plan |
| **Skills to Evaluate** | Concrete list of competencies to assess |

### 2. Context-Preserving History Management
- **Before:** `turn_ctx.items = turn_ctx.items[-4:]` (erased the system prompt after 2 turns!)
- **After:** Always preserves `turn_ctx.items[0]` (the rich system prompt with Resume + JD) + the most recent 10 messages for ongoing conversation context.

### 3. Interview-Type Specific Prompts
Added tailored strategies for each type:
- **Technical**: Technical depth, coding concepts, architecture trade-offs
- **Behavioral**: STAR method (Situation, Task, Action, Result)
- **System Design**: Scalability, failure modes, data flow, architecture
- **HR**: Culture fit, career trajectory, soft skills, motivations
- **Coding**: Algorithmic thinking, edge cases, time/space complexity
- **Sales**: Discovery, objection handling, closing, product articulation

### 4. Resume & JD Grounded Questions
The prompt now explicitly instructs the AI to:
- Reference specific companies, projects, and tech stacks from the candidate's resume
- Match resume items against the job description requirements
- Actively probe gaps between what the candidate knows and what the role requires

## How to Test

1. Restart the agent worker if running:
   ```bash
   python run_agent.py dev
   ```
2. Create a new interview:
   - Upload a resume (PDF/DOCX)
   - Paste a Job Description
   - Choose role, experience level, interview type, difficulty, and style
3. Start the interview
4. **Observe:** The AI will greet you by name, reference your actual resume/projects, and ask questions relevant to both your background and the target job!

---
**Date**: 2026-08-31
