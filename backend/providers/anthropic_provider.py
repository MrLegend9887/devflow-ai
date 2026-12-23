
"""Anthropic provider integration."""

from anthropic import (
    AsyncAnthropic,
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    AuthenticationError,
    PermissionDeniedError,
    RateLimitError,
)


async def test_anthropic_connection(
    api_key: str,
) -> tuple[bool, str, bool]:
    """Verify credentials through the Anthropic Models API.

    Returns:
        (success, message, credential_invalid)
    """

    try:
        async with AsyncAnthropic(
            api_key=api_key,
            timeout=15.0,
            max_retries=0,
        ) as client:
            response = await client.models.list(limit=1)

        if response.data is None:
            return False, "Anthropic returned an unexpected response.", False

        return (
            True,
            "Anthropic API authentication verified successfully.",
            False,
        )

    except AuthenticationError:
        return False, "Authentication failed. Check the API key.", True

    except PermissionDeniedError:
        return (
            False,
            "The API key does not have permission to access this resource.",
            False,
        )

    except RateLimitError:
        return False, "Anthropic rate limit reached. Try again later.", False

    except APITimeoutError:
        return False, "Anthropic API request timed out.", False

    except APIConnectionError:
        return False, "Could not connect to the Anthropic API.", False

    except APIStatusError as exc:
        return False, f"Anthropic API returned HTTP {exc.status_code}.", False

    except Exception:
        return False, "Unexpected error while testing Anthropic connectivity.", False
