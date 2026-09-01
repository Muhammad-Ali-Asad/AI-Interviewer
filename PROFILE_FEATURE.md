# User Profile Feature - Complete Guide

## Overview
Added a comprehensive user profile system where candidates can pre-fill their background information. The AI interviewer will have this context upfront and skip basic questions, diving straight into deeper technical/behavioral questions.

---

## What Was Added

### 🗄️ Backend Changes

#### 1. **Database Schema** (`backend/app/models/__init__.py`)
Added profile fields to the `User` model:
- `bio` - Professional summary
- `current_role` - Current job title
- `years_of_experience` - Years in the field
- `education` - Educational background
- `skills` - Comma-separated skill list
- `linkedin_url` - LinkedIn profile
- `github_url` - GitHub profile
- `portfolio_url` - Personal website
- `location` - City/region
- `phone` - Contact number

#### 2. **API Schemas** (`backend/app/schemas/__init__.py`)
- Updated `UserRead` to include all profile fields
- Added `UserProfileUpdate` schema for PATCH requests

#### 3. **Profile API** (`backend/app/api/profile.py`)
New endpoints:
- `GET /api/profile` - Fetch current user's profile
- `PATCH /api/profile` - Update profile (partial updates supported)

#### 4. **AI Interviewer Integration** (`backend/app/agents/interviewer_agent.py`)
- Modified `_build_system_prompt()` to accept `user_profile` parameter
- Loads user profile from database during interview initialization
- Injects profile data into system prompt with clear note to AI:
  - "The candidate has already provided this background"
  - "You do NOT need to ask about these basics"
  - "Reference them naturally and move to deeper questions"
- Profile takes precedence over resume for candidate name

---

### 💻 Frontend Changes

#### 1. **Types** (`frontend/types/index.ts`)
- Extended `User` type with profile fields
- Added `UserProfileUpdate` type

#### 2. **API Service** (`frontend/services/api.ts`)
New `profileApi` object:
```typescript
profileApi.get()           // Fetch profile
profileApi.update(payload) // Update profile
```

#### 3. **Navigation** (`frontend/components/app-shell.tsx`)
- Added "Profile" link to sidebar navigation
- Icon: `UserCircle`

#### 4. **Profile Page** (`frontend/app/dashboard/profile/page.tsx`)
Beautiful, comprehensive form with:
- Real-time save with success feedback
- Two sections: "Basic Information" and "Professional Links"
- Fields: Name, Bio, Role, Experience, Education, Skills, Location, Phone, LinkedIn, GitHub, Portfolio
- Auto-loads existing profile data
- Disabled email field (read-only)
- Demo account badge

---

## Database Migration Required

Since we added new columns to the `User` table, you need to either:

### Option 1: Auto-migration (if using SQLModel's create_all)
The new columns will be added automatically on next server restart because `init_db()` calls `SQLModel.metadata.create_all(engine)`.

**Restart the backend:**
```bash
cd backend
uvicorn app.main:app --reload
```

### Option 2: Manual migration (Alembic)
If you're using Alembic for migrations:
```bash
cd backend
alembic revision --autogenerate -m "Add user profile fields"
alembic upgrade head
```

### Option 3: Database Reset (Dev only!)
```bash
# Drop and recreate tables (WARNING: DELETES ALL DATA)
# Only for development!
```

---

## How It Works

### 1. User Fills Profile
- User navigates to `/dashboard/profile`
- Fills in their background information
- Clicks "Save Profile"
- Data is stored in the database

### 2. Profile Injection During Interview
When an interview starts:

```python
# interviewer_agent.py:_run_interview()

# Load user profile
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

# Pass to system prompt
system_prompt = _build_system_prompt(
    ...,
    user_profile=user_profile,
)
```

### 3. AI Sees Pre-filled Context
The AI system prompt includes:

```
=== CANDIDATE'S PROFILE (Pre-filled Background) ===
Bio: Senior Software Engineer with 8 years experience in distributed systems
Current role: Staff Engineer
Years of experience: 8
Education: B.S. Computer Science, MIT
Profile skills: Python, Go, Kubernetes, AWS, System Design
Location: San Francisco, CA
LinkedIn: https://linkedin.com/in/johndoe
GitHub: https://github.com/johndoe
Portfolio: https://johndoe.com
=== END OF PROFILE ===

NOTE: The candidate has already provided this background information in their profile.
You do NOT need to ask about these basics — reference them naturally and move to deeper questions.
```

### 4. AI Adapts Behavior
**Without Profile:**
```
AI: "Hi! Tell me about yourself and your background."
User: [Has to repeat everything]
```

**With Profile:**
```
AI: "Hi John! I see you're a Staff Engineer with 8 years of experience at 
     Google working on distributed systems. I'd love to dive right into your 
     work on the Spanner team — can you walk me through a particularly 
     challenging scalability problem you solved there?"
```

---

## Testing the Feature

### 1. Start Backend & Agent
```bash
# Terminal 1 - Backend
cd backend
uvicorn app.main:app --reload

# Terminal 2 - Agent
cd backend
python run_agent.py dev
```

### 2. Start Frontend
```bash
# Terminal 3
cd frontend
npm run dev
```

### 3. Test Flow
1. Login to dashboard
2. Navigate to **Profile** in sidebar
3. Fill in your information:
   - Name: John Doe
   - Bio: "Senior ML Engineer specializing in recommendation systems"
   - Current Role: "Staff ML Engineer"
   - Years: 8
   - Education: "M.S. Computer Science, Stanford"
   - Skills: "Python, TensorFlow, Kubernetes, System Design"
   - Location: "San Francisco"
4. Click **Save Profile**
5. Create a new interview
6. Start the interview
7. **Observe:** AI greets you by name and references your profile details!

---

## Example Interview Comparison

### Before Profile Feature

```
AI: "Hello! Thanks for joining. To start, can you tell me a bit about yourself?"
User: "I'm a software engineer with 8 years of experience..."
AI: "Great. And what technologies are you most experienced with?"
User: "Python, React, AWS..."
AI: "Wonderful. Now let's talk about..."
```
*Wastes 2-3 minutes on basics*

### After Profile Feature

```
AI: "Hi Sarah! Great to meet you. I see you're a Staff Engineer with 8 years 
     of experience working on distributed systems at Google. I noticed you have 
     strong Python and Kubernetes skills. Let's dive right in — tell me about 
     the most complex system design challenge you faced on the Spanner team."
```
*Immediately gets to the substance*

---

## API Reference

### GET /api/profile
Fetch current user's profile.

**Response:**
```json
{
  "id": "uuid",
  "email": "john@example.com",
  "full_name": "John Doe",
  "is_demo": false,
  "bio": "Senior ML Engineer...",
  "current_role": "Staff ML Engineer",
  "years_of_experience": 8,
  "education": "M.S. Computer Science, Stanford",
  "skills": "Python, TensorFlow, Kubernetes",
  "linkedin_url": "https://linkedin.com/in/johndoe",
  "github_url": "https://github.com/johndoe",
  "portfolio_url": "https://johndoe.com",
  "location": "San Francisco",
  "phone": "+1 555-1234"
}
```

### PATCH /api/profile
Update profile (partial updates).

**Request:**
```json
{
  "bio": "Updated bio text",
  "current_role": "Principal Engineer",
  "skills": "Python, Go, Rust, Kubernetes"
}
```

**Response:** Same as GET (full updated profile)

---

## Files Modified/Created

### Backend
- ✏️ `backend/app/models/__init__.py` - Added profile fields to User model
- ✏️ `backend/app/schemas/__init__.py` - Added UserProfileUpdate schema
- ✏️ `backend/app/api/__init__.py` - Registered profile router
- ✏️ `backend/app/agents/interviewer_agent.py` - Profile injection logic
- ✨ `backend/app/api/profile.py` - NEW profile API endpoints

### Frontend
- ✏️ `frontend/types/index.ts` - Extended User type
- ✏️ `frontend/services/api.ts` - Added profileApi
- ✏️ `frontend/components/app-shell.tsx` - Added Profile nav link
- ✨ `frontend/app/dashboard/profile/page.tsx` - NEW profile page

---

## Benefits

✅ **Saves time** - Skip repetitive background questions  
✅ **Better interviews** - AI asks deeper, more relevant questions  
✅ **Personalized** - AI references specific details from profile  
✅ **Flexible** - Profile is optional; works with or without resume  
✅ **Privacy-aware** - User controls what info to share  
✅ **Professional** - Clean, beautiful UI matching existing design  

---

**Status**: ✅ Complete  
**Date**: 2026-08-31  
**Testing**: Ready for testing after backend restart
