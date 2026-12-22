from typing import Optional

from fastapi import APIRouter, HTTPException

from lib.common import get_or_404, log_activity, regex_q
from lib.dates import now_iso
from lib.db import db
from models.domain import Activity, Approval, ApprovalDecision, Memory, MemoryCreate, Settings

router = APIRouter(tags=["memory", "approvals", "activity", "settings"])


# ---------------- Memory ----------------
@router.get("/memories", response_model=list[Memory])
async def list_memories(project_id: Optional[str] = None, memory_type: Optional[str] = None, q: Optional[str] = None):
    flt: dict = {}
    if project_id:
        flt["project_id"] = project_id
    if memory_type:
        flt["memory_type"] = memory_type
    if q:
        flt["$or"] = [{"title": regex_q(q)}, {"content": regex_q(q)}, {"rationale": regex_q(q)}]
    return await db.memories.find(flt, {"_id": 0}).sort("updated_at", -1).to_list(1000)


@router.post("/memories", response_model=Memory, status_code=201)
async def create_memory(body: MemoryCreate):
    await get_or_404("projects", body.project_id, "Project")
    if body.memory_type == "decision" and not body.rationale.strip():
        raise HTTPException(422, "Architectural decisions require a rationale")
    mem = Memory(**body.model_dump())
    await db.memories.insert_one(mem.model_dump())
    await log_activity("memory", f"Added {mem.memory_type} memory \"{mem.title}\"", mem.project_id, "success")
    return mem


@router.put("/memories/{id}", response_model=Memory)
async def update_memory(id: str, body: MemoryCreate):
    await get_or_404("memories", id, "Memory")
    await get_or_404("projects", body.project_id, "Project")
    if body.memory_type == "decision" and not body.rationale.strip():
        raise HTTPException(422, "Architectural decisions require a rationale")
    await db.memories.update_one({"id": id}, {"$set": {**body.model_dump(), "updated_at": now_iso()}})
    await log_activity("memory", f"Updated memory \"{body.title}\"", body.project_id)
    return await get_or_404("memories", id, "Memory")


@router.delete("/memories/{id}", status_code=204)
async def delete_memory(id: str):
    mem = await get_or_404("memories", id, "Memory")
    await db.memories.delete_one({"id": id})
    await log_activity("memory", f"Deleted memory \"{mem['title']}\"", mem["project_id"], "warning")


# ---------------- Approvals ----------------
@router.get("/approvals", response_model=list[Approval])
async def list_approvals(status: Optional[str] = None, project_id: Optional[str] = None):
    flt = {k: v for k, v in {"status": status, "project_id": project_id}.items() if v}
    return await db.approvals.find(flt, {"_id": 0}).sort("created_at", -1).to_list(500)


@router.post("/approvals/{id}/decision", response_model=Approval)
async def decide_approval(id: str, body: ApprovalDecision):
    ap = await get_or_404("approvals", id, "Approval")
    if ap["status"] != "pending":
        raise HTTPException(409, f"Approval already {ap['status']}")
    await db.approvals.update_one({"id": id}, {"$set": {"status": body.decision, "decision_note": body.note, "decided_at": now_iso()}})
    await log_activity("approval", f"{body.decision.capitalize()}: {ap['title']}", ap["project_id"],
                       "success" if body.decision == "approved" else "warning")
    return await get_or_404("approvals", id, "Approval")


# ---------------- Activity ----------------
@router.get("/activity", response_model=list[Activity])
async def list_activity(q: Optional[str] = None, type: Optional[str] = None,
                        project_id: Optional[str] = None, limit: int = 200):
    flt: dict = {}
    if q:
        flt["message"] = regex_q(q)
    if type:
        flt["type"] = type
    if project_id:
        flt["project_id"] = project_id
    return await db.activity.find(flt, {"_id": 0}).sort("created_at", -1).to_list(min(limit, 1000))


# ---------------- Settings ----------------
@router.get("/settings", response_model=Settings)
async def get_settings():
    doc = await db.settings.find_one({"id": "workspace"}, {"_id": 0, "id": 0})
    return Settings(**doc) if doc else Settings()


@router.put("/settings", response_model=Settings)
async def update_settings(body: Settings):
    await db.settings.update_one({"id": "workspace"}, {"$set": body.model_dump()}, upsert=True)
    await log_activity("settings", "Updated workspace settings")
    return body
