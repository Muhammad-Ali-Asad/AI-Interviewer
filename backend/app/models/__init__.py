from datetime import datetime, timezone
from enum import Enum
from typing import Optional
from uuid import UUID, uuid4

from pgvector.sqlalchemy import Vector
from sqlalchemy import Column
from sqlmodel import Field, Relationship, SQLModel


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class InterviewType(str, Enum):
    technical = "technical"
    behavioral = "behavioral"
    system_design = "system_design"
    hr = "hr"
    coding = "coding"
    sales = "sales"
    custom = "custom"


class ExperienceLevel(str, Enum):
    entry = "entry"
    junior = "junior"
    mid = "mid"
    senior = "senior"
    lead = "lead"


class Difficulty(str, Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"
    adaptive = "adaptive"


class InterviewStyle(str, Enum):
    professional = "professional"
    friendly = "friendly"
    strict = "strict"
    technical = "technical"


class InterviewStatus(str, Enum):
    draft = "draft"
    ready = "ready"
    in_progress = "in_progress"
    completed = "completed"
    evaluating = "evaluating"
    failed = "failed"


class Speaker(str, Enum):
    ai = "ai"
    candidate = "candidate"
    system = "system"


class User(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    email: str = Field(index=True, unique=True)
    hashed_password: str
    full_name: str
    is_demo: bool = False
    created_at: datetime = Field(default_factory=utcnow)

    # Profile fields
    bio: Optional[str] = None
    current_role: Optional[str] = None
    years_of_experience: Optional[int] = None
    education: Optional[str] = None
    skills: Optional[str] = None  # Comma-separated
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    location: Optional[str] = None
    phone: Optional[str] = None

    resumes: list["Resume"] = Relationship(back_populates="user")
    job_descriptions: list["JobDescription"] = Relationship(back_populates="user")
    interviews: list["Interview"] = Relationship(back_populates="user")


class Resume(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id", index=True)
    filename: str
    content_type: str
    raw_text: str = ""
    extracted_json: Optional[str] = None
    created_at: datetime = Field(default_factory=utcnow)

    user: Optional[User] = Relationship(back_populates="resumes")
    interviews: list["Interview"] = Relationship(back_populates="resume")


class JobDescription(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id", index=True)
    title: Optional[str] = None
    source: str = "paste"
    raw_text: str
    extracted_json: Optional[str] = None
    created_at: datetime = Field(default_factory=utcnow)

    user: Optional[User] = Relationship(back_populates="job_descriptions")
    interviews: list["Interview"] = Relationship(back_populates="job_description")


class Interview(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id", index=True)
    resume_id: Optional[UUID] = Field(default=None, foreign_key="resume.id")
    job_description_id: Optional[UUID] = Field(default=None, foreign_key="jobdescription.id")
    interview_type: InterviewType
    target_role: str
    experience_level: ExperienceLevel
    status: InterviewStatus = InterviewStatus.draft
    livekit_room: Optional[str] = None
    interview_plan_json: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=utcnow)

    user: Optional[User] = Relationship(back_populates="interviews")
    resume: Optional[Resume] = Relationship(back_populates="interviews")
    job_description: Optional[JobDescription] = Relationship(back_populates="interviews")
    configuration: Optional["InterviewConfiguration"] = Relationship(back_populates="interview")
    questions: list["InterviewQuestion"] = Relationship(back_populates="interview")
    transcript_messages: list["TranscriptMessage"] = Relationship(back_populates="interview")
    evaluation: Optional["InterviewEvaluation"] = Relationship(back_populates="interview")
    report: Optional["InterviewReport"] = Relationship(back_populates="interview")


class InterviewConfiguration(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    interview_id: UUID = Field(foreign_key="interview.id", unique=True)
    duration_minutes: int = 30
    num_questions: int = 10
    difficulty: Difficulty = Difficulty.adaptive
    style: InterviewStyle = InterviewStyle.professional
    voice: str = "alloy"

    interview: Optional[Interview] = Relationship(back_populates="configuration")


class InterviewQuestion(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    interview_id: UUID = Field(foreign_key="interview.id", index=True)
    order_index: int
    text: str
    topic: Optional[str] = None
    difficulty: Optional[str] = None
    asked_at: Optional[datetime] = None

    interview: Optional[Interview] = Relationship(back_populates="questions")
    answers: list["InterviewAnswer"] = Relationship(back_populates="question")


class InterviewAnswer(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    question_id: UUID = Field(foreign_key="interviewquestion.id", index=True)
    transcript: str
    score: Optional[float] = None
    feedback_json: Optional[str] = None
    attempt_number: int = 1
    created_at: datetime = Field(default_factory=utcnow)

    question: Optional[InterviewQuestion] = Relationship(back_populates="answers")


class TranscriptMessage(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    interview_id: UUID = Field(foreign_key="interview.id", index=True)
    speaker: Speaker
    text: str
    created_at: datetime = Field(default_factory=utcnow)

    interview: Optional[Interview] = Relationship(back_populates="transcript_messages")


class InterviewEvaluation(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    interview_id: UUID = Field(foreign_key="interview.id", unique=True)
    overall_score: float
    technical_score: float
    communication_score: float
    problem_solving_score: float
    relevance_score: float
    confidence_score: float
    depth_score: Optional[float] = None
    final_assessment: str = ""
    created_at: datetime = Field(default_factory=utcnow)

    interview: Optional[Interview] = Relationship(back_populates="evaluation")
    topic_scores: list["TopicScore"] = Relationship(back_populates="evaluation")


class TopicScore(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    evaluation_id: UUID = Field(foreign_key="interviewevaluation.id", index=True)
    topic: str
    score: float

    evaluation: Optional[InterviewEvaluation] = Relationship(back_populates="topic_scores")


class InterviewReport(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    interview_id: UUID = Field(foreign_key="interview.id", unique=True)
    strengths_json: str = "[]"
    weaknesses_json: str = "[]"
    recommendations_json: str = "[]"
    question_analysis_json: str = "[]"
    created_at: datetime = Field(default_factory=utcnow)

    interview: Optional[Interview] = Relationship(back_populates="report")


class DocumentChunk(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id", index=True)
    source_type: str
    source_id: UUID
    chunk_index: int
    content: str
    embedding: list[float] = Field(sa_column=Column(Vector(1536)))
    created_at: datetime = Field(default_factory=utcnow)
