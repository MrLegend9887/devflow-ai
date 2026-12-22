from typing import Optional

from fastapi import APIRouter, HTTPException

from lib.common import get_or_404, log_activity
from lib.dates import now_iso
from lib.db import db
from models.domain import Execution, Handover, LogLine, ReassignRequest, TimelineEvent

router = APIRouter(tags=["executions"])


@router.get("/executions", response_model=list[Execution])
async def list_executions(project_id: Optional[str] = None, task_id: Optional[str] = None,
                          agent_id: Optional[str] = None, status: Optional[str] = None, limit: int = 200):
    flt = {k: v for k, v in {"project_id": project_id, "task_id": task_id, "agent_id": agent_id, "status": status}.items() if v}
    return await db.executions.find(flt, {"_id": 0}).sort("started_at", -1).to_list(min(limit, 1000))


@router.get("/executions/{id}", response_model=Execution)
async def get_execution(id: str):
    return await get_or_404("executions", id, "Execution")


async def _queue_attempt(prev: dict, agent_id: Optional[str], reason: str) -> Execution:
    """Create a new QUEUED attempt. Nothing is executed: provider execution is a placeholder in this build."""
    agent = await db.agents.find_one({"id": agent_id}, {"_id": 0}) if agent_id else None
    count = await db.executions.count_documents({"task_id": prev["task_id"]})
    now = now_iso()
    ex = Execution(
        task_id=prev["task_id"], project_id=prev["project_id"], agent_id=agent_id,
        provider_id=agent["provider_id"] if agent else prev.get("provider_id"),
        attempt_number=count + 1, status="queued", started_at=now,
        logs=[
            LogLine(ts=now, level="info", message=f"{reason} — attempt #{count + 1} created from {prev['short_id']}"),
            LogLine(ts=now, level="info", message="Context package prepared from project memory and previous handover"),
            LogLine(ts=now, level="warn", message="Provider execution is not connected yet — attempt is queued, not running"),
        ],
        timeline=[TimelineEvent(ts=now, label="Task queued", state="done"),
                  TimelineEvent(ts=now, label="Agent selected", state="done" if agent else "pending"),
                  TimelineEvent(ts=now, label="Awaiting provider execution", state="pending")],
    )
    ex.short_id = f"EX-{ex.id[:6].upper()}"
    await db.executions.insert_one(ex.model_dump())
    await db.tasks.update_one({"id": prev["task_id"]}, {"$set": {"status": "queued", "assigned_agent_id": agent_id, "provider_id": ex.provider_id, "updated_at": now}})
    return ex


@router.post("/executions/{id}/retry", response_model=Execution, status_code=201)
async def retry_execution(id: str):
    prev = await get_or_404("executions", id, "Execution")
    if prev["status"] in ("running", "queued"):
        raise HTTPException(409, "Only finished, failed or interrupted executions can be retried")
    ex = await _queue_attempt(prev, prev.get("agent_id"), "Retry requested")
    await log_activity("execution", f"Retry queued for {prev['short_id']} (attempt #{ex.attempt_number})", prev["project_id"])
    return ex


@router.post("/executions/{id}/reassign", response_model=Execution, status_code=201)
async def reassign_execution(id: str, body: ReassignRequest):
    prev = await get_or_404("executions", id, "Execution")
    if prev["status"] in ("running", "queued"):
        raise HTTPException(409, "Interrupt the execution before reassigning it")
    agent = await get_or_404("agents", body.agent_id, "Agent")
    if not agent.get("enabled", True):
        raise HTTPException(422, "Agent is disabled")
    ex = await _queue_attempt(prev, body.agent_id, f"Reassigned to {agent['name']}")
    await log_activity("assignment", f"Reassigned {prev['short_id']} to {agent['name']}", prev["project_id"])
    return ex


@router.post("/executions/{id}/interrupt", response_model=Execution)
async def interrupt_execution(id: str):
    ex = await get_or_404("executions", id, "Execution")
    if ex["status"] not in ("running", "queued"):
        raise HTTPException(409, "Only running or queued executions can be interrupted")
    now = now_iso()
    handover = Handover(
        completed_work=[c["file"] for c in ex.get("git_changes", [])] or ["No committed work recorded"],
        unfinished_work=["Remaining completion criteria for this task"],
        git_state="Working tree must be inspected by the next agent before continuing",
        errors=[l["message"] for l in ex.get("logs", []) if l["level"] == "error"],
        next_step="Inspect the repository, verify prior changes, then resume from the task's completion criteria",
    )
    logs = ex.get("logs", []) + [LogLine(ts=now, level="warn", message="Execution interrupted by Developer — handover recorded").model_dump()]
    await db.executions.update_one({"id": id}, {"$set": {"status": "interrupted", "completed_at": now, "logs": logs, "handover": handover.model_dump()}})
    await db.tasks.update_one({"id": ex["task_id"]}, {"$set": {"status": "blocked", "updated_at": now}})
    if ex.get("agent_id"):
        await db.agents.update_one({"id": ex["agent_id"]}, {"$set": {"status": "available", "current_task_id": None}})
    await log_activity("execution", f"Interrupted {ex['short_id']} — handover generated", ex["project_id"], "warning")
    return await get_execution(id)
