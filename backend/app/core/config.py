from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://postgres:postgres@localhost:5432/ai_interview_coach"
    jwt_secret: str = "change-me-to-a-long-random-secret"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7
    cors_origins: str = "http://localhost:3000"

    livekit_url: str = ""
    livekit_api_key: str = ""
    livekit_api_secret: str = ""
    livekit_agent_name: str = "interview-coach"

    llm_provider: str = "groq"
    llm_api_key: str = ""
    llm_model: str = "llama-3.3-70b-versatile"
    llm_base_url: str = ""

    stt_provider: str = "groq"
    stt_api_key: str = ""
    stt_model: str = "whisper-large-v3-turbo"
    stt_base_url: str = ""

    tts_provider: str = "edge-tts"
    tts_api_key: str = ""
    tts_model: str = ""
    tts_voice: str = "alloy"
    tts_base_url: str = ""

    embedding_provider: str = "groq"
    embedding_api_key: str = ""
    embedding_model: str = "llama-3.3-70b-versatile"
    embedding_base_url: str = ""

    upload_dir: str = "./uploads"
    max_upload_mb: int = 10
    demo_mode_enabled: bool = True

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
