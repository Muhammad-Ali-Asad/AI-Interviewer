from typing import Any

from app.core.config import get_settings
from app.providers.base import EmbeddingProvider, LLMProvider, STTProvider, TTSProvider


class UnconfiguredProviderError(RuntimeError):
    pass


class FallbackLLMProvider(LLMProvider):
    """Development fallback used when no LLM key is configured."""

    async def generate(self, messages: list[dict[str, str]], **kwargs: Any) -> str:
        last = messages[-1]["content"] if messages else ""
        return (
            "Thank you. Let's continue. Can you walk me through a recent project "
            f"that is most relevant to this role? (dev fallback; prompt excerpt: {last[:120]})"
        )

    async def generate_json(self, messages: list[dict[str, str]], schema: dict[str, Any]) -> dict[str, Any]:
        return {
            "overall_score": 0,
            "technical_score": 0,
            "communication_score": 0,
            "problem_solving_score": 0,
            "relevance_score": 0,
            "confidence_score": 0,
            "strengths": [],
            "weaknesses": ["LLM provider is not configured"],
            "recommendations": ["Set LLM_API_KEY to enable real evaluation"],
            "topic_scores": [],
            "final_assessment": "Evaluation skipped because no LLM provider is configured.",
        }


class FallbackSTTProvider(STTProvider):
    async def transcribe(self, audio_bytes: bytes, mime_type: str = "audio/wav") -> str:
        return ""


class FallbackTTSProvider(TTSProvider):
    async def synthesize(self, text: str, voice: str | None = None) -> bytes:
        return b""


class FallbackEmbeddingProvider(EmbeddingProvider):
    async def embed(self, texts: list[str]) -> list[list[float]]:
        return [[0.0] * 1536 for _ in texts]


def get_llm_provider() -> LLMProvider:
    settings = get_settings()
    if not settings.llm_api_key:
        return FallbackLLMProvider()
    if settings.llm_provider == "groq":
        from app.providers.llm import GroqLLMProvider
        return GroqLLMProvider()
    from app.providers.llm import OpenAILLMProvider
    return OpenAILLMProvider()


def get_stt_provider() -> STTProvider:
    settings = get_settings()
    if not settings.stt_api_key:
        return FallbackSTTProvider()
    if settings.stt_provider == "groq":
        from app.providers.stt import GroqSTTProvider
        return GroqSTTProvider()
    from app.providers.stt import OpenAISTTProvider
    return OpenAISTTProvider()


def get_tts_provider() -> TTSProvider:
    settings = get_settings()
    if settings.tts_provider == "edge-tts":
        from app.providers.tts import EdgeTTSProvider
        return EdgeTTSProvider()
    if not settings.tts_api_key:
        return FallbackTTSProvider()
    from app.providers.tts import OpenAITTSProvider
    return OpenAITTSProvider()


def get_embedding_provider() -> EmbeddingProvider:
    settings = get_settings()
    if not settings.embedding_api_key:
        return FallbackEmbeddingProvider()
    if settings.embedding_provider == "groq":
        from app.providers.embeddings import GroqEmbeddingProvider
        return GroqEmbeddingProvider()
    from app.providers.embeddings import OpenAIEmbeddingProvider
    return OpenAIEmbeddingProvider()
