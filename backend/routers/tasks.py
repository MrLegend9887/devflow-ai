from typing import Optional

from fastapi import APIRouter, HTTPException

from lib.common import get_or_404, log_activity, regex_q
from lib.dates import now_iso
from lib.db import db
from models.domain import Task, TaskCreate, TaskStatusUpdate

router = APIRouter(tags=["tasks"])


async def _validate(body: TaskCreate, self_id: Optional[str] = None) -> None:
    await get_or_404("projects", body.project_id, "Project")
    if body.assigned_agent_id:
        agent = await get_or_404("agents", body.assigned_agent_id, "Agent")
        if body.provider_id and agent["provider_id"] != body.provider_id:
            raise HTTPException(422, "Assigned agent does not belong to the selected provider")
    if body.provider_id:
        await get_or_404("providers", body.provider_id, "Provider")
    if self_id and self_id in body.dependencies:
        raise HTTPException(422, "A task cannot depend on itself")
    if body.dependencies:
        found = await db.tasks.count_documents({"id": {"$in": body.dependencies}})
        if found != len(set(body.dependencies)):
            raise HTTPException(422, "One or more dependencies do not exist")


@router.get("/tasks", response_model=list[Task])
async def list_tasks(project_id: Optional[str] = None, status: Optional[str] = None,
                     agent_id: Optional[str] = None, q: Optional[str] = None):
    flt: dict = {}
    if project_id:
        flt["project_id"] = project_id
    if status:
        flt["status"] = status
    if agent_id:
        flt["assigned_agent_id"] = agent_id
    if q:
        flt["title"] = regex_q(q)
    return await db.tasks.find(flt, {"_id": 0}).sort("created_at", -1).to_list(1000)


@router.post("/tasks", response_model=Task, status_code=201)
async def create_task(body: TaskCreate):
    if body.assigned_agent_id and not body.provider_id:
        agent = await get_or_404("agents", body.assigned_agent_id, "Agent")
        body.provider_id = agent["provider_id"]
    await _validate(body)
    task = Task(**body.model_dump())
    await db.tasks.insert_one(task.model_dump())
    await log_activity("task", f"Created task \"{task.title}\"", task.project_id, "success")
    if task.assigned_agent_id:
        agent = await db.agents.find_one({"id": task.assigned_agent_id})
        await log_activity("assignment", f"Assigned \"{task.title}\" to {agent['name'] if agent else 'agent'}", task.project_id)
    return task


@router.get("/tasks/{id}", response_model=Task)
async def get_task(id: str):
    return await get_or_404("tasks", id, "Task")


@router.put("/tasks/{id}", response_model=Task)
async def update_task(id: str, body: TaskCreate):
    old = await get_or_404("tasks", id, "Task")
    if body.assigned_agent_id and not body.provider_id:
        agent = await get_or_404("agents", body.assigned_agent_id, "Agent")
        body.provider_id = agent["provider_id"]
    await _validate(body, id)
    await db.tasks.update_one({"id": id}, {"$set": {**body.model_dump(), "updated_at": now_iso()}})
    if body.assigned_agent_id and body.assigned_agent_id != old.get("assigned_agent_id"):
        agent = await db.agents.find_one({"id": body.assigned_agent_id})
        await log_activity("assignment", f"Reassigned \"{body.title}\" to {agent['name'] if agent else 'agent'}", body.project_id)
    else:
        await log_activity("task", f"Updated task \"{body.title}\"", body.project_id)
    return await get_task(id)


@router.patch("/tasks/{id}/status", response_model=Task)
async def update_task_status(id: str, body: TaskStatusUpdate):
    task = await get_or_404("tasks", id, "Task")
    await db.tasks.update_one({"id": id}, {"$set": {"status": body.status, "updated_at": now_iso()}})
    await log_activity("task", f"Moved \"{task['title']}\" from {task['status']} to {body.status}", task["project_id"])
    return await get_task(id)


@router.delete("/tasks/{id}", status_code=204)
async def delete_task(id: str):
    task = await get_or_404("tasks", id, "Task")
    await db.tasks.delete_one({"id": id})
    await db.tasks.update_many({"dependencies": id}, {"$pull": {"dependencies": id}})
    await log_activity("task", f"Deleted task \"{task['title']}\"", task["project_id"], "warning")
