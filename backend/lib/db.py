"""Shared Mongo handle — import `client`/`db` from here (server.py, routers, seed.py)."""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

logger = logging.getLogger(__name__)

# One entry per collection: every field a route filters, sorts, or dedupes on. Applied by ensure_indexes() at startup.
INDEXES: dict[str, list[IndexModel]] = {
    "status_checks": [IndexModel([("timestamp", DESCENDING)], name="timestamp_desc")],
    "projects": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("updated_at", DESCENDING)], name="updated")],
    "tasks": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("project_id", ASCENDING), ("status", ASCENDING)], name="project_status")],
    "agents": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "providers": [
    IndexModel([("id", ASCENDING)], name="id", unique=True),
    IndexModel([("provider_type", ASCENDING)],name="provider_type_unique",unique=True,),],
    "executions": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("project_id", ASCENDING), ("started_at", DESCENDING)], name="project_started"), IndexModel([("task_id", ASCENDING)], name="task")],
    "memories": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("project_id", ASCENDING), ("memory_type", ASCENDING)], name="project_type")],
    "approvals": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("status", ASCENDING), ("created_at", DESCENDING)], name="status_created")],
    "activity": [IndexModel([("created_at", DESCENDING)], name="created"), IndexModel([("type", ASCENDING)], name="type")],
    "commits": [IndexModel([("project_id", ASCENDING), ("created_at", DESCENDING)], name="project_created")],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:  # one at a time so a bad spec skips only itself
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:  # never block boot on an index; the log line names what to fix
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)
