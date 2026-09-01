import httpx

from app.core.config import get_settings
from app.providers.base import EmbeddingProvider


class OpenAIEmbeddingProvider(EmbeddingProvider):
    async def embed(self, texts: list[str]) -> list[list[float]]:
        settings = get_settings()
        base = settings.embedding_base_url or "https://api.openai.com/v1"
        payload = {"model": settings.embedding_model, "input": texts}
        headers = {"Authorization": f"Bearer {settings.embedding_api_key}"}
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                f"{base}/embeddings",
                json=payload,
                headers=headers,
            )
            response.raise_for_status()
            data = response.json()["data"]
        return [item["embedding"] for item in sorted(data, key=lambda x: x["index"])]


class GroqEmbeddingProvider(EmbeddingProvider):
    async def embed(self, texts: list[str]) -> list[list[float]]:
        settings = get_settings()
        base = settings.embedding_base_url or "https://api.groq.com/openai/v1"
        payload = {"model": settings.embedding_model, "input": texts}
        headers = {"Authorization": f"Bearer {settings.embedding_api_key}"}
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                f"{base}/embeddings",
                json=payload,
                headers=headers,
            )
            response.raise_for_status()
            data = response.json()["data"]
        return [item["embedding"] for item in sorted(data, key=lambda x: x["index"])]
