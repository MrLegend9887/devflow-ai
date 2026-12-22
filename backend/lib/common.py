"""Shared helpers: Mongo doc cleanup, 404 lookups, activity logging, credential encryption."""
import os
from typing import Any, Optional

from cryptography.fernet import Fernet
from fastapi import HTTPException

from lib.db import db
from models.domain import Activity


def clean(doc: Optional[dict]) -> Optional[dict]:
    if doc is not None:
        doc.pop("_id", None)
    return doc


async def get_or_404(collection: str, id: str, label: str) -> dict:
    doc = await db[collection].find_one({"id": id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail=f"{label} not found")
    return doc


async def log_activity(type_: str, message: str, project_id: Optional[str] = None,severity: str = "info", actor: str = "Developer") -> None:
    entry = Activity(type=type_, message=message, project_id=project_id, severity=severity, actor=actor)  # type: ignore[arg-type]
    await db.activity.insert_one(entry.model_dump())


def _fernet() -> Fernet:
    secret = os.environ.get("CREDENTIALS_SECRET")

    if not secret:
        raise RuntimeError(
            "CREDENTIALS_SECRET is missing. "
            "Configure it in the root .env file."
        )

    try:
        return Fernet(secret.encode("utf-8"))
    except (TypeError, ValueError) as exc:
        raise RuntimeError(
            "CREDENTIALS_SECRET is invalid. "
            "Generate a valid Fernet key."
        ) from exc


def encrypt_secret(value: str) -> str:
    return _fernet().encrypt(value.encode()).decode()


def mask_key(value: str) -> str:
    prefix = value[:6] if len(value) > 12 else value[:3]
    return f"{prefix}••••••••{value[-4:]}"


def regex_q(q: Optional[str]) -> Optional[dict[str, Any]]:
    import re
    return {"$regex": re.escape(q), "$options": "i"} if q else None
