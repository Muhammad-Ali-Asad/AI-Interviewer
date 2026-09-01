from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from app.models import Difficulty, ExperienceLevel, InterviewStatus, InterviewStyle, InterviewType


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=1)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserRead(BaseModel):
    id: UUID
    email: EmailStr
    full_name: str
    is_demo: bool
    bio: Optional[str] = None
    current_role: Optional[str] = None
    years_of_experience: Optional[int] = None
    education: Optional[str] = None
    skills: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    location: Optional[str] = None
    phone: Optional[str] = None


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    bio: Optional[str] = None
    current_role: Optional[str] = None
    years_of_experience: Optional[int] = Field(None, ge=0, le=60)
    education: Optional[str] = None
    skills: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    location: Optional[str] = None
    phone: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class ResumeRead(BaseModel):
    id: UUID
    filename: str
    content_type: str
    raw_text: str
    extracted: Optional[dict] = None
    created_at: datetime


class JobDescriptionCreate(BaseModel):
    text: str = Field(min_length=20)
    title: Optional[str] = None


class JobDescriptionRead(BaseModel):
    id: UUID
    title: Optional[str]
    source: str
    raw_text: str
    extracted: Optional[dict] = None
    created_at: datetime


class InterviewConfigIn(BaseModel):
    duration_minutes: int = 30
    num_questions: int = 10
    difficulty: Difficulty = Difficulty.adaptive
    style: InterviewStyle = InterviewStyle.professional
    voice: str = "alloy"


class InterviewCreate(BaseModel):
    interview_type: InterviewType
    target_role: str
    experience_level: ExperienceLevel
    resume_id: Optional[UUID] = None
    job_description_id: Optional[UUID] = None
    configuration: InterviewConfigIn = Field(default_factory=InterviewConfigIn)


class InterviewRead(BaseModel):
    id: UUID
    interview_type: InterviewType
    target_role: str
    experience_level: ExperienceLevel
    status: InterviewStatus
    resume_id: Optional[UUID]
    job_description_id: Optional[UUID]
    livekit_room: Optional[str]
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    created_at: datetime
    configuration: Optional[InterviewConfigIn] = None
    overall_score: Optional[float] = None


class DashboardAnalytics(BaseModel):
    total_interviews: int
    completed_interviews: int
    average_score: float
    best_score: float
    improvement_percentage: float


class TranscriptMessageRead(BaseModel):
    id: UUID
    speaker: str
    text: str
    created_at: datetime


class InterviewPlanRead(BaseModel):
    topics: list[str]
    skills_to_evaluate: list[str]
    difficulty: str
    estimated_duration: int


class RetryQuestionRequest(BaseModel):
    question_id: str


class InterviewReportRead(BaseModel):
    evaluation: Optional[dict] = None
    report: Optional[dict] = None
    topic_scores: list[dict] = []


class InterviewReadWithReport(InterviewRead):
    report: Optional[InterviewReportRead] = None
