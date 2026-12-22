from typing import Optional

from fastapi import APIRouter, HTTPException

from lib.common import get_or_404, log_activity, regex_q
from lib.dates import now_iso
from lib.db import db
from models.domain import Commit, Project, ProjectCreate

router = APIRouter(tags=["projects"])

ACTIVE = {"queued", "running", "blocked", "pending"}


async def _with_stats(docs: list[dict]) -> list[Project]:
    ids = [d["id"] for d in docs]
    counts: dict[str, dict[str, int]] = {}
    async for row in db.tasks.aggregate([
        {"$match": {"project_id": {"$in": ids}}},
        {"$group": {"_id": {"p": "$project_id", "s": "$status"}, "n": {"$sum": 1}}},
    ]):
        counts.setdefault(row["_id"]["p"], {})[row["_id"]["s"]] = row["n"]
    out = []
    for d in docs:
        c = counts.get(d["id"], {})
        total = sum(v for k, v in c.items() if k != "cancelled")
        done = c.get("completed", 0)
        d.update(total_tasks=total, completed_tasks=done,
                 active_tasks=sum(v for k, v in c.items() if k in ACTIVE),
                 progress=round(done * 100 / total) if total else 0)
        out.append(Project(**d))
    return out


@router.get("/projects", response_model=list[Project])
async def list_projects(q: Optional[str] = None, status: Optional[str] = None):
    flt: dict = {}
    if q:
        flt["$or"] = [{"name": regex_q(q)}, {"description": regex_q(q)}]
    if status:
        flt["status"] = status
    docs = await db.projects.find(flt, {"_id": 0}).sort("updated_at", -1).to_list(500)
    return await _with_stats(docs)


@router.post("/projects", response_model=Project, status_code=201)
async def create_project(body: ProjectCreate):
    if await db.projects.find_one({"name": body.name}):
        raise HTTPException(409, "A project with this name already exists")
    project = Project(**body.model_dump())
    await db.projects.insert_one(project.model_dump())
    await log_activity("project", f"Registered project {project.name}", project.id, "success")
    return project


@router.get("/projects/{id}", response_model=Project)
async def get_project(id: str):
    return (await _with_stats([await get_or_404("projects", id, "Project")]))[0]


@router.put("/projects/{id}", response_model=Project)
async def update_project(id: str, body: ProjectCreate):
    await get_or_404("projects", id, "Project")
    await db.projects.update_one({"id": id}, {"$set": {**body.model_dump(), "updated_at": now_iso()}})
    await log_activity("project", f"Updated project {body.name}", id)
    return await get_project(id)


@router.delete("/projects/{id}", status_code=204)
async def delete_project(id: str):
    doc = await get_or_404("projects", id, "Project")
    for coll in ("tasks", "executions", "memories", "approvals", "commits"):
        await db[coll].delete_many({"project_id": id})
    await db.projects.delete_one({"id": id})
    await log_activity("project", f"Deleted project {doc['name']}", None, "warning")


@router.get("/projects/{id}/commits", response_model=list[Commit])
async def list_commits(id: str):
    await get_or_404("projects", id, "Project")
    return await db.commits.find({"project_id": id}, {"_id": 0}).sort("created_at", -1).to_list(200)
