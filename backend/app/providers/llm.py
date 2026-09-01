import json
import logging
import re
from typing import Any

import httpx

from app.core.config import get_settings
from app.providers.base import LLMProvider

logger = logging.getLogger("llm_provider")


def _extract_json(raw: str) -> dict[str, Any]:
    """Extract and parse JSON from LLM response text."""
    # Remove markdown code blocks if present
    cleaned = re.sub(r"^```(?:json)?\s*", "", raw.strip(), flags=re.MULTILINE)
    cleaned = re.sub(r"```\s*$", "", cleaned, flags=re.MULTILINE).strip()

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1:
        raise ValueError(f"LLM did not return JSON object. Raw response: {raw[:300]}")

    json_str = cleaned[start : end + 1]
    return json.loads(json_str)


class OpenAILLMProvider(LLMProvider):
    async def generate(self, messages: list[dict[str, str]], **kwargs: Any) -> str:
        settings = get_settings()
        base = settings.llm_base_url or "https://api.openai.com/v1"
        headers = {
            "Authorization": f"Bearer {settings.llm_api_key}",
            "Content-Type": "application/json",
        }
        payload: dict[str, Any] = {
            "model": settings.llm_model,
            "messages": messages,
            "temperature": kwargs.get("temperature", 0.4),
        }
        if "response_format" in kwargs:
            payload["response_format"] = kwargs["response_format"]

        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(f"{base}/chat/completions", json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
        return data["choices"][0]["message"]["content"]

    async def generate_json(self, messages: list[dict[str, str]], schema: dict[str, Any]) -> dict[str, Any]:
        # Merge schema instruction into the first system message or prepend one
        augmented_messages: list[dict[str, str]] = []
        schema_instruction = f"\nYou MUST respond with valid JSON matching this schema: {json.dumps(schema)}"

        has_system = False
        for msg in messages:
            if msg.get("role") == "system" and not has_system:
                augmented_messages.append({
                    "role": "system",
                    "content": msg["content"] + schema_instruction,
                })
                has_system = True
            else:
                augmented_messages.append(msg)

        if not has_system:
            augmented_messages.insert(0, {
                "role": "system",
                "content": f"You are a helpful assistant. {schema_instruction}",
            })

        raw = await self.generate(
            augmented_messages,
            temperature=0.2,
            response_format={"type": "json_object"},
        )
        return _extract_json(raw)


class GroqLLMProvider(LLMProvider):
    async def generate(self, messages: list[dict[str, str]], **kwargs: Any) -> str:
        settings = get_settings()
        base = settings.llm_base_url.strip() if settings.llm_base_url else ""
        if not base:
            base = "https://api.groq.com/openai/v1"
        base = base.rstrip("/")

        headers = {
            "Authorization": f"Bearer {settings.llm_api_key.strip()}",
            "Content-Type": "application/json",
        }
        payload: dict[str, Any] = {
            "model": settings.llm_model or "llama-3.3-70b-versatile",
            "messages": messages,
            "temperature": kwargs.get("temperature", 0.4),
        }
        if "response_format" in kwargs:
            payload["response_format"] = kwargs["response_format"]

        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(f"{base}/chat/completions", json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
        return data["choices"][0]["message"]["content"]

    async def generate_json(self, messages: list[dict[str, str]], schema: dict[str, Any]) -> dict[str, Any]:
        # Merge schema instruction into the first system message to prevent out-of-order system message errors
        augmented_messages: list[dict[str, str]] = []
        schema_instruction = f"\nYou MUST respond with valid JSON matching this schema: {json.dumps(schema)}"

        has_system = False
        for msg in messages:
            if msg.get("role") == "system" and not has_system:
                augmented_messages.append({
                    "role": "system",
                    "content": msg["content"] + schema_instruction,
                })
                has_system = True
            else:
                augmented_messages.append(msg)

        if not has_system:
            augmented_messages.insert(0, {
                "role": "system",
                "content": f"You are a helpful assistant. {schema_instruction}",
            })

        raw = await self.generate(
            augmented_messages,
            temperature=0.2,
            response_format={"type": "json_object"},
        )
        return _extract_json(raw)
