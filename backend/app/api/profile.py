from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.core.db import get_session
from app.core.security import get_current_user
from app.models import User
from app.schemas import UserProfileUpdate, UserRead

router = APIRouter(prefix="/api/profile", tags=["profile"])


@router.get("", response_model=UserRead)
def get_profile(
    user: Annotated[User, Depends(get_current_user)],
) -> UserRead:
    return UserRead(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_demo=user.is_demo,
        bio=user.bio,
        current_role=user.current_role,
        years_of_experience=user.years_of_experience,
        education=user.education,
        skills=user.skills,
        linkedin_url=user.linkedin_url,
        github_url=user.github_url,
        portfolio_url=user.portfolio_url,
        location=user.location,
        phone=user.phone,
    )


@router.patch("", response_model=UserRead)
def update_profile(
    payload: UserProfileUpdate,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> UserRead:
    # Update only provided fields
    if payload.full_name is not None:
        user.full_name = payload.full_name
    if payload.bio is not None:
        user.bio = payload.bio
    if payload.current_role is not None:
        user.current_role = payload.current_role
    if payload.years_of_experience is not None:
        user.years_of_experience = payload.years_of_experience
    if payload.education is not None:
        user.education = payload.education
    if payload.skills is not None:
        user.skills = payload.skills
    if payload.linkedin_url is not None:
        user.linkedin_url = payload.linkedin_url
    if payload.github_url is not None:
        user.github_url = payload.github_url
    if payload.portfolio_url is not None:
        user.portfolio_url = payload.portfolio_url
    if payload.location is not None:
        user.location = payload.location
    if payload.phone is not None:
        user.phone = payload.phone

    session.add(user)
    session.commit()
    session.refresh(user)

    return UserRead(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_demo=user.is_demo,
        bio=user.bio,
        current_role=user.current_role,
        years_of_experience=user.years_of_experience,
        education=user.education,
        skills=user.skills,
        linkedin_url=user.linkedin_url,
        github_url=user.github_url,
        portfolio_url=user.portfolio_url,
        location=user.location,
        phone=user.phone,
    )
