import json
from typing import Optional

from sqlmodel import Session, select

from app.models import Interview, InterviewEvaluation, InterviewStatus, User
from app.schemas import DashboardAnalytics, InterviewRead


def serialize_interview(interview: Interview) -> InterviewRead:
    config = None
    if interview.configuration:
        config = {
            "duration_minutes": interview.configuration.duration_minutes,
            "num_questions": interview.configuration.num_questions,
            "difficulty": interview.configuration.difficulty,
            "style": interview.configuration.style,
            "voice": interview.configuration.voice,
        }
    overall = interview.evaluation.overall_score if interview.evaluation else None
    return InterviewRead(
        id=interview.id,
        interview_type=interview.interview_type,
        target_role=interview.target_role,
        experience_level=interview.experience_level,
        status=interview.status,
        resume_id=interview.resume_id,
        job_description_id=interview.job_description_id,
        livekit_room=interview.livekit_room,
        started_at=interview.started_at,
        completed_at=interview.completed_at,
        created_at=interview.created_at,
        configuration=config,
        overall_score=overall,
    )


def build_dashboard(session: Session, user: User) -> DashboardAnalytics:
    interviews = session.exec(select(Interview).where(Interview.user_id == user.id)).all()
    completed = [item for item in interviews if item.status == InterviewStatus.completed]
    scores: list[float] = []
    for item in completed:
        evaluation = session.exec(
            select(InterviewEvaluation).where(InterviewEvaluation.interview_id == item.id)
        ).first()
        if evaluation:
            scores.append(evaluation.overall_score)

    average = round(sum(scores) / len(scores), 1) if scores else 0.0
    best = round(max(scores), 1) if scores else 0.0
    improvement = 0.0
    if len(scores) >= 2:
        chronological = []
        ordered = sorted(completed, key=lambda i: i.created_at)
        for item in ordered:
            evaluation = session.exec(
                select(InterviewEvaluation).where(InterviewEvaluation.interview_id == item.id)
            ).first()
            if evaluation:
                chronological.append(evaluation.overall_score)
        if len(chronological) >= 2 and chronological[0] > 0:
            improvement = round(((chronological[-1] - chronological[0]) / chronological[0]) * 100, 1)

    return DashboardAnalytics(
        total_interviews=len(interviews),
        completed_interviews=len(completed),
        average_score=average,
        best_score=best,
        improvement_percentage=improvement,
    )


def parse_json_field(value: Optional[str]) -> Optional[dict | list]:
    if not value:
        return None
    return json.loads(value)
