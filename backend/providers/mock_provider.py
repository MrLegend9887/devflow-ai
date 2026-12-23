"""Deterministic mock provider for local development."""

from datetime import datetime, timezone


async def test_mock_connection() -> tuple[bool, str]:
    """Verify that the local mock provider is available."""

    return (
        True,
        "Mock provider is operational. No external API was contacted.",
    )


async def generate_mock_response(
    prompt: str,
    model: str = "devflow-mock-v1",
) -> dict:
    """Generate a deterministic response for development testing."""

    if not prompt.strip():
        raise ValueError("Prompt cannot be empty.")

    return {
        "model": model,
        "content": (
            "[SIMULATED RESPONSE]\n"
            "The DevFlow mock provider received your prompt.\n"
            f"Prompt length: {len(prompt)} characters.\n"
            "No external AI model was used."
        ),
        "simulated": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }