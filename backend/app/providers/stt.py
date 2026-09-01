import httpx

from app.core.config import get_settings
from app.providers.base import STTProvider


class OpenAISTTProvider(STTProvider):
    async def transcribe(self, audio_bytes: bytes, mime_type: str = "audio/wav") -> str:
        settings = get_settings()
        base = settings.stt_base_url or "https://api.openai.com/v1"
        files = {"file": ("audio.wav", audio_bytes, mime_type)}
        data = {"model": settings.stt_model}
        headers = {"Authorization": f"Bearer {settings.stt_api_key}"}
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                f"{base}/audio/transcriptions",
                headers=headers,
                data=data,
                files=files,
            )
            response.raise_for_status()
            return response.json().get("text", "")


class GroqSTTProvider(STTProvider):
    async def transcribe(self, audio_bytes: bytes, mime_type: str = "audio/wav") -> str:
        settings = get_settings()
        base = settings.stt_base_url or "https://api.groq.com/openai/v1"
        files = {"file": ("audio.wav", audio_bytes, mime_type)}
        data = {"model": settings.stt_model}
        headers = {"Authorization": f"Bearer {settings.stt_api_key}"}
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                f"{base}/audio/transcriptions",
                headers=headers,
                data=data,
                files=files,
            )
            response.raise_for_status()
            return response.json().get("text", "")
