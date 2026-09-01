import asyncio
import io

import httpx

from app.core.config import get_settings
from app.providers.base import TTSProvider


class OpenAITTSProvider(TTSProvider):
    async def synthesize(self, text: str, voice: str | None = None) -> bytes:
        settings = get_settings()
        base = settings.tts_base_url or "https://api.openai.com/v1"
        payload = {
            "model": settings.tts_model,
            "input": text,
            "voice": voice or settings.tts_voice,
        }
        headers = {"Authorization": f"Bearer {settings.tts_api_key}"}
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                f"{base}/audio/speech",
                json=payload,
                headers=headers,
            )
            response.raise_for_status()
            return response.content


class EdgeTTSProvider(TTSProvider):
    """Free Microsoft Edge TTS — no API key required."""

    VOICE_MAP: dict[str, str] = {
        "alloy": "en-US-GuyNeural",
        "echo": "en-US-ChristopherNeural",
        "fable": "en-US-AndrewNeural",
        "onyx": "en-US-ChristopherNeural",
        "nova": "en-US-JennyNeural",
        "shimmer": "en-US-AriaNeural",
    }

    async def synthesize(self, text: str, voice: str | None = None) -> bytes:
        import edge_tts

        settings = get_settings()
        voice_name = self.VOICE_MAP.get(
            voice or settings.tts_voice,
            voice or settings.tts_voice or "en-US-GuyNeural",
        )

        communicate = edge_tts.Communicate(text, voice_name)
        audio_data = io.BytesIO()

        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_data.write(chunk["data"])

        return audio_data.getvalue()
