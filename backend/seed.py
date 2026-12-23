"""Idempotent provider seed for DevFlow AI."""

import asyncio

from lib.db import db, ensure_indexes
from models.domain import Provider


async def seed_providers() -> None:
    """Create missing providers without overwriting existing records."""

    provider_configs = [
        {
            "name": "Anthropic",
            "provider_type": "anthropic",
            "description": "Claude models via the Anthropic API.",
            "models": [
                "claude-sonnet-4.5",
                "claude-opus-4.1",
                "claude-haiku-4.5",
            ],
        },
        {
            "name": "Google AI",
            "provider_type": "google",
            "description": "Gemini models via the Google AI API.",
            "models": [
                "gemini-2.5-pro",
                "gemini-2.5-flash",
            ],
        },
        {
            "name": "OpenAI",
            "provider_type": "openai",
            "description": "GPT models via the OpenAI API.",
            "models": [
                "gpt-5",
                "gpt-5-mini",
                "gpt-4.1",
            ],
        },
        {
            "name": "DevFlow Mock",
            "provider_type": "mock",
            "description": "Local simulated provider for development and orchestration testing. No external AI API is used.",
            "models": [
                "devflow-mock-v1",
            ],
        },
    ]

    for config in provider_configs:
        existing = await db.providers.find_one(
            {"provider_type": config["provider_type"]}
        )

        if existing:
            print(f"Provider already exists: {config['name']}")
            continue

        provider = Provider(**config)
        await db.providers.insert_one(provider.model_dump())

        print(f"Created provider: {config['name']}")


async def main() -> None:
    await ensure_indexes()
    await seed_providers()


if __name__ == "__main__":
    asyncio.run(main())