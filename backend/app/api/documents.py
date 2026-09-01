import json
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlmodel import Session, select

from app.core.db import get_session
from app.core.security import get_current_user
from app.models import JobDescription, Resume, User
from app.rag.retriever import store_document_chunks
from app.schemas import JobDescriptionCreate, JobDescriptionRead, ResumeRead
from app.services.documents import extract_text_from_bytes, read_upload
from app.services.intelligence import heuristic_job_extract, heuristic_resume_extract
from app.services.interviews import parse_json_field

router = APIRouter(prefix="/api", tags=["documents"])


@router.post("/resumes/upload", response_model=ResumeRead)
async def upload_resume(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
    file: UploadFile = File(...),
) -> ResumeRead:
    data, content_type = await read_upload(file)
    try:
        raw_text = extract_text_from_bytes(file.filename or "resume", content_type, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not parse resume") from exc
    extracted = heuristic_resume_extract(raw_text)
    resume = Resume(
        user_id=user.id,
        filename=file.filename or "resume",
        content_type=content_type,
        raw_text=raw_text,
        extracted_json=json.dumps(extracted),
    )
    session.add(resume)
    session.flush()
    await store_document_chunks(session, user.id, "resume", resume.id, raw_text)
    session.commit()
    session.refresh(resume)
    return ResumeRead(
        id=resume.id,
        filename=resume.filename,
        content_type=resume.content_type,
        raw_text=resume.raw_text,
        extracted=extracted,
        created_at=resume.created_at,
    )


@router.get("/resumes/{resume_id}", response_model=ResumeRead)
def get_resume(
    resume_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> ResumeRead:
    resume = session.get(Resume, resume_id)
    if resume is None or resume.user_id != user.id:
        raise HTTPException(status_code=404, detail="Resume not found")
    return ResumeRead(
        id=resume.id,
        filename=resume.filename,
        content_type=resume.content_type,
        raw_text=resume.raw_text,
        extracted=parse_json_field(resume.extracted_json),
        created_at=resume.created_at,
    )


@router.post("/job-descriptions/analyze", response_model=JobDescriptionRead)
async def analyze_job_description(
    payload: JobDescriptionCreate,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> JobDescriptionRead:
    extracted = heuristic_job_extract(payload.text)
    job = JobDescription(
        user_id=user.id,
        title=payload.title,
        source="paste",
        raw_text=payload.text,
        extracted_json=json.dumps(extracted),
    )
    session.add(job)
    session.flush()
    await store_document_chunks(session, user.id, "job_description", job.id, payload.text)
    session.commit()
    session.refresh(job)
    return JobDescriptionRead(
        id=job.id,
        title=job.title,
        source=job.source,
        raw_text=job.raw_text,
        extracted=extracted,
        created_at=job.created_at,
    )


@router.post("/job-descriptions/upload", response_model=JobDescriptionRead)
async def upload_job_description(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
    file: UploadFile = File(...),
) -> JobDescriptionRead:
    data, content_type = await read_upload(file)
    raw_text = extract_text_from_bytes(file.filename or "job", content_type, data)
    extracted = heuristic_job_extract(raw_text)
    job = JobDescription(
        user_id=user.id,
        title=file.filename,
        source="upload",
        raw_text=raw_text,
        extracted_json=json.dumps(extracted),
    )
    session.add(job)
    session.flush()
    await store_document_chunks(session, user.id, "job_description", job.id, raw_text)
    session.commit()
    session.refresh(job)
    return JobDescriptionRead(
        id=job.id,
        title=job.title,
        source=job.source,
        raw_text=job.raw_text,
        extracted=extracted,
        created_at=job.created_at,
    )
