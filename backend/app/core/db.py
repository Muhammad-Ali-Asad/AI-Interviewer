from collections.abc import Generator
from functools import lru_cache

from sqlalchemy import Engine
from sqlmodel import Session, SQLModel, create_engine

from app.core.config import get_settings


@lru_cache
def get_engine() -> Engine:
    url = get_settings().database_url
    if url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)
    if url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
    else:
        connect_args = {"prepare_threshold": None}
    return create_engine(url, echo=False, pool_pre_ping=True, connect_args=connect_args)


def init_db() -> None:
    import app.models  # noqa: F401

    engine = get_engine()
    url = get_settings().database_url
    if url.startswith("postgresql"):
        with engine.begin() as conn:
            conn.execute(__import__("sqlalchemy").text("CREATE EXTENSION IF NOT EXISTS vector"))

            # Add profile columns to existing user table if they don't exist
            profile_columns = [
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "bio" TEXT',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "current_role" VARCHAR',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "years_of_experience" INTEGER',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "education" VARCHAR',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "skills" VARCHAR',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "linkedin_url" VARCHAR',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "github_url" VARCHAR',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "portfolio_url" VARCHAR',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "location" VARCHAR',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "phone" VARCHAR',
            ]

            for stmt in profile_columns:
                conn.execute(__import__("sqlalchemy").text(stmt))

    SQLModel.metadata.create_all(engine)


def get_session() -> Generator[Session, None, None]:
    with Session(get_engine()) as session:
        yield session
