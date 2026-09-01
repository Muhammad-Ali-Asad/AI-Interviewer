from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from app.core.db import get_session
from app.core.security import create_access_token, get_current_user, hash_password, verify_password
from app.models import User
from app.schemas import TokenResponse, UserCreate, UserLogin, UserRead

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/signup", response_model=TokenResponse)
def signup(payload: UserCreate, session: Annotated[Session, Depends(get_session)]) -> TokenResponse:
    existing = session.exec(select(User).where(User.email == payload.email.lower())).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")
    user = User(
        email=payload.email.lower(),
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    token = create_access_token(str(user.id))
    return TokenResponse(
        access_token=token,
        user=UserRead(id=user.id, email=user.email, full_name=user.full_name, is_demo=user.is_demo),
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, session: Annotated[Session, Depends(get_session)]) -> TokenResponse:
    user = session.exec(select(User).where(User.email == payload.email.lower())).first()
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    token = create_access_token(str(user.id))
    return TokenResponse(
        access_token=token,
        user=UserRead(id=user.id, email=user.email, full_name=user.full_name, is_demo=user.is_demo),
    )


@router.get("/me", response_model=UserRead)
def me(user: Annotated[User, Depends(get_current_user)]) -> UserRead:
    return UserRead(id=user.id, email=user.email, full_name=user.full_name, is_demo=user.is_demo)


@router.post("/demo", response_model=TokenResponse)
def demo_login(session: Annotated[Session, Depends(get_session)]) -> TokenResponse:
    email = "demo@interviewcoach.com"
    user = session.exec(select(User).where(User.email == email)).first()
    if user is None:
        user = User(
            email=email,
            hashed_password=hash_password("demo-not-for-production"),
            full_name="Demo Candidate",
            is_demo=True,
        )
        session.add(user)
        session.commit()
        session.refresh(user)
    token = create_access_token(str(user.id), extra={"demo": True})
    return TokenResponse(
        access_token=token,
        user=UserRead(id=user.id, email=user.email, full_name=user.full_name, is_demo=user.is_demo),
    )
