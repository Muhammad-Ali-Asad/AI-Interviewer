import json
from datetime import datetime, timezone
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import selectinload
from sqlmodel import Session, select

from app.core.config import get_settings
from app.core.db import get_session
from app.core.security import get_current_user
from app.models import (
    Interview,
    InterviewAnswer,
    InterviewConfiguration,
    InterviewEvaluation,
    InterviewQuestion,
    InterviewReport,
    InterviewStatus,
    TopicScore,
    TranscriptMessage,
    User,
)
from app.schemas import InterviewCreate, InterviewPlanRead, InterviewRead, TranscriptMessageRead
from app.services.intelligence import build_interview_plan
from app.services.interviews import serialize_interview

router = APIRouter(prefix="/api/interviews", tags=["interviews"])


def _owned_interview(session: Session, user: User, interview_id: UUID) -> Interview:
    interview = session.get(Interview, interview_id)
    if interview is None or interview.user_id != user.id:
        raise HTTPException(status_code=404, detail="Interview not found")
    return interview


@router.post("", response_model=InterviewRead)
def create_interview(
    payload: InterviewCreate,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> InterviewRead:
    interview = Interview(
        user_id=user.id,
        resume_id=payload.resume_id,
        job_description_id=payload.job_description_id,
        interview_type=payload.interview_type,
        target_role=payload.target_role,
        experience_level=payload.experience_level,
        status=InterviewStatus.draft,
    )
    session.add(interview)
    session.flush()
    config = InterviewConfiguration(
        interview_id=interview.id,
        duration_minutes=payload.configuration.duration_minutes,
        num_questions=payload.configuration.num_questions,
        difficulty=payload.configuration.difficulty,
        style=payload.configuration.style,
        voice=payload.configuration.voice,
    )
    session.add(config)
    session.commit()
    interview = session.exec(
        select(Interview)
        .where(Interview.id == interview.id)
        .options(selectinload(Interview.configuration), selectinload(Interview.evaluation))
    ).one()
    return serialize_interview(interview)


@router.get("", response_model=list[InterviewRead])
def list_interviews(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> list[InterviewRead]:
    interviews = session.exec(
        select(Interview)
        .where(Interview.user_id == user.id)
        .options(selectinload(Interview.configuration), selectinload(Interview.evaluation))
        .order_by(Interview.created_at.desc())
    ).all()
    return [serialize_interview(item) for item in interviews]


@router.get("/{interview_id}", response_model=InterviewRead)
def get_interview(
    interview_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> InterviewRead:
    interview = _owned_interview(session, user, interview_id)
    interview = session.exec(
        select(Interview)
        .where(Interview.id == interview.id)
        .options(selectinload(Interview.configuration), selectinload(Interview.evaluation))
    ).one()
    return serialize_interview(interview)


@router.post("/{interview_id}/prepare", response_model=InterviewPlanRead)
def prepare_interview(
    interview_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> InterviewPlanRead:
    interview = _owned_interview(session, user, interview_id)
    duration = interview.configuration.duration_minutes if interview.configuration else 30
    difficulty = interview.configuration.difficulty.value if interview.configuration else "adaptive"
    plan = build_interview_plan(interview.target_role, interview.interview_type.value, difficulty, duration)
    interview.interview_plan_json = json.dumps(plan)
    interview.status = InterviewStatus.ready
    session.add(interview)
    session.commit()
    inner = plan["interview_plan"]
    return InterviewPlanRead(
        topics=inner["topics"],
        skills_to_evaluate=inner["skills_to_evaluate"],
        difficulty=inner["difficulty"],
        estimated_duration=inner["estimated_duration"],
    )


@router.post("/{interview_id}/start", response_model=InterviewRead)
def start_interview(
    interview_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> InterviewRead:
    interview = _owned_interview(session, user, interview_id)
    interview.status = InterviewStatus.in_progress
    interview.started_at = datetime.now(timezone.utc)
    interview.livekit_room = interview.livekit_room or f"interview-{interview.id}"
    session.add(interview)
    session.commit()
    session.refresh(interview)
    return serialize_interview(interview)


@router.post("/{interview_id}/complete", response_model=InterviewRead)
async def complete_interview(
    interview_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> InterviewRead:
    interview = _owned_interview(session, user, interview_id)
    interview.status = InterviewStatus.completed
    interview.completed_at = datetime.now(timezone.utc)
    session.add(interview)
    session.commit()

    # Create a fresh session for evaluation to avoid transaction issues
    from app.core.db import get_engine
    from sqlmodel import Session as SQLSession
    try:
        with SQLSession(get_engine()) as eval_session:
            from app.agents.evaluator_agent import evaluate_interview
            await evaluate_interview(eval_session, interview_id)
    except Exception as e:
        import logging
        logging.getLogger("interviews").warning("Evaluation failed for %s: %s", interview_id, e)

    # Refresh in the original session
    session.refresh(interview)
    return serialize_interview(interview)


@router.get("/{interview_id}/transcript", response_model=list[TranscriptMessageRead])
def get_transcript(
    interview_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> list[TranscriptMessageRead]:
    _owned_interview(session, user, interview_id)
    messages = session.exec(
        select(TranscriptMessage)
        .where(TranscriptMessage.interview_id == interview_id)
        .order_by(TranscriptMessage.created_at)
    ).all()
    return [
        TranscriptMessageRead(id=m.id, speaker=m.speaker.value, text=m.text, created_at=m.created_at)
        for m in messages
    ]


@router.get("/{interview_id}/report")
def get_report(
    interview_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
):
    _owned_interview(session, user, interview_id)
    evaluation = session.exec(
        select(InterviewEvaluation).where(InterviewEvaluation.interview_id == interview_id)
    ).first()
    report = session.exec(
        select(InterviewReport).where(InterviewReport.interview_id == interview_id)
    ).first()
    topic_scores = []
    if evaluation:
        topic_scores = session.exec(
            select(TopicScore).where(TopicScore.evaluation_id == evaluation.id)
        ).all()

    result: dict = {"evaluation": None, "report": None, "topic_scores": []}
    if evaluation:
        result["evaluation"] = {
            "overall_score": evaluation.overall_score,
            "technical_score": evaluation.technical_score,
            "communication_score": evaluation.communication_score,
            "problem_solving_score": evaluation.problem_solving_score,
            "relevance_score": evaluation.relevance_score,
            "confidence_score": evaluation.confidence_score,
            "depth_score": evaluation.depth_score,
            "final_assessment": evaluation.final_assessment,
        }
        result["topic_scores"] = [{"topic": ts.topic, "score": ts.score} for ts in topic_scores]
    if report:
        result["report"] = {
            "strengths": json.loads(report.strengths_json),
            "weaknesses": json.loads(report.weaknesses_json),
            "recommendations": json.loads(report.recommendations_json),
            "question_analysis": json.loads(report.question_analysis_json),
        }
    return result


@router.post("/{interview_id}/retry-question")
def retry_question(
    interview_id: UUID,
    payload: dict,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
):
    interview = _owned_interview(session, user, interview_id)
    question_id = payload.get("question_id")
    if not question_id:
        raise HTTPException(status_code=400, detail="question_id is required")
    question = session.get(InterviewQuestion, UUID(question_id))
    if question is None or question.interview_id != interview_id:
        raise HTTPException(status_code=404, detail="Question not found")

    existing_answers = session.exec(
        select(InterviewAnswer)
        .where(InterviewAnswer.question_id == question.id)
        .order_by(InterviewAnswer.attempt_number.desc())
    ).all()
    attempt_number = (existing_answers[0].attempt_number + 1) if existing_answers else 1

    return {
        "question_id": str(question.id),
        "question_text": question.text,
        "topic": question.topic,
        "attempt_number": attempt_number,
        "previous_answers": [
            {"attempt": a.attempt_number, "transcript": a.transcript, "score": a.score}
            for a in existing_answers
        ],
    }


@router.delete("/{interview_id}")
def delete_interview(
    interview_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
):
    """Delete an interview and all related data (transcript, questions, answers, evaluation, report)."""
    interview = _owned_interview(session, user, interview_id)

    # Delete all related data in correct order (respecting foreign key constraints)

    # 1. Delete topic scores (depends on evaluation)
    if interview.evaluation:
        session.exec(
            select(TopicScore).where(TopicScore.evaluation_id == interview.evaluation.id)
        ).all()
        for ts in session.exec(select(TopicScore).where(TopicScore.evaluation_id == interview.evaluation.id)):
            session.delete(ts)

    # 2. Delete evaluation
    if interview.evaluation:
        session.delete(interview.evaluation)

    # 3. Delete report
    if interview.report:
        session.delete(interview.report)

    # 4. Delete answers (depends on questions)
    for question in interview.questions:
        for answer in question.answers:
            session.delete(answer)

    # 5. Delete questions
    for question in interview.questions:
        session.delete(question)

    # 6. Delete transcript messages
    for transcript in interview.transcript_messages:
        session.delete(transcript)

    # 7. Delete configuration
    if interview.configuration:
        session.delete(interview.configuration)

    # 8. Finally delete the interview itself
    session.delete(interview)
    session.commit()

    return {"success": True, "message": "Interview deleted successfully"}
