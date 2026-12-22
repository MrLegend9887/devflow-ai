import re
from typing import Optional

from fastapi import APIRouter, HTTPException

from lib.common import encrypt_secret, get_or_404, log_activity, mask_key
from lib.dates import now_iso
from lib.db import db
from models.domain import Agent, AgentCreate, EnabledUpdate, Provider, ProviderKeyUpdate, ProviderTestResult

router = APIRouter(tags=["agents", "providers"])

# Expected key shapes per provider. This is a format check only — no live provider call is made.
KEY_PATTERNS = {
    "anthropic": (re.compile(r"^sk-ant-[A-Za-z0-9_\-]{20,}$"), "sk-ant-…"),
    "openai": (re.compile(r"^sk-(proj-)?[A-Za-z0-9_\-]{20,}$"), "sk-… or sk-proj-…"),
    "google": (re.compile(r"^AIza[0-9A-Za-z_\-]{35}$"), "AIza… (39 chars)"),
}


# ---------------- Agents ----------------
@router.get("/agents", response_model=list[Agent])
async def list_agents(provider_id: Optional[str] = None):
    flt = {"provider_id": provider_id} if provider_id else {}
    return await db.agents.find(flt, {"_id": 0}).sort("created_at", 1).to_list(200)


@router.post("/agents", response_model=Agent, status_code=201)
async def create_agent(body: AgentCreate):
    provider = await get_or_404("providers", body.provider_id, "Provider")
    if body.model not in provider["models"]:
        raise HTTPException(422, f"Model must be one of: {', '.join(provider['models'])}")
    agent = Agent(**body.model_dump(), status="available" if body.enabled else "offline")
    await db.agents.insert_one(agent.model_dump())
    await log_activity("agent", f"Registered agent {agent.name} ({provider['name']} · {agent.model})", None, "success")
    return agent


@router.get("/agents/{id}", response_model=Agent)
async def get_agent(id: str):
    return await get_or_404("agents", id, "Agent")


@router.put("/agents/{id}", response_model=Agent)
async def update_agent(id: str, body: AgentCreate):
    await get_or_404("agents", id, "Agent")
    provider = await get_or_404("providers", body.provider_id, "Provider")
    if body.model not in provider["models"]:
        raise HTTPException(422, f"Model must be one of: {', '.join(provider['models'])}")
    await db.agents.update_one({"id": id}, {"$set": body.model_dump()})
    await log_activity("agent", f"Reconfigured agent {body.name}")
    return await get_agent(id)


@router.patch("/agents/{id}/enabled", response_model=Agent)
async def set_agent_enabled(id: str, body: EnabledUpdate):
    agent = await get_or_404("agents", id, "Agent")
    status = agent["status"]
    if not body.enabled:
        status = "offline"
    elif status == "offline":
        status = "available"
    await db.agents.update_one({"id": id}, {"$set": {"enabled": body.enabled, "status": status, "last_activity": now_iso()}})
    await log_activity("agent", f"{'Enabled' if body.enabled else 'Disabled'} agent {agent['name']}")
    return await get_agent(id)


@router.delete("/agents/{id}", status_code=204)
async def delete_agent(id: str):
    agent = await get_or_404("agents", id, "Agent")
    await db.agents.delete_one({"id": id})
    await db.tasks.update_many({"assigned_agent_id": id}, {"$set": {"assigned_agent_id": None}})
    await log_activity("agent", f"Removed agent {agent['name']}", None, "warning")


# ---------------- Providers ----------------
@router.get("/providers", response_model=list[Provider])
async def list_providers():
    return await db.providers.find({}, {"_id": 0, "encrypted_key": 0}).sort("name", 1).to_list(50)


async def _provider(id: str) -> dict:
    doc = await get_or_404("providers", id, "Provider")
    doc.pop("encrypted_key", None)
    return doc


@router.put("/providers/{id}/key", response_model=Provider)
async def set_provider_key(id: str, body: ProviderKeyUpdate):
    p = await _provider(id)
    key = body.api_key.strip()
    await db.providers.update_one({"id": id}, {"$set": {
        "encrypted_key": encrypt_secret(key), "key_hint": mask_key(key), "key_updated_at": now_iso(),
        "status": "not_configured", "last_check_ok": None, "last_check_message": "Key saved — run a test to validate its format",
    }})
    await log_activity("provider", f"Updated API key for {p['name']}")
    return await _provider(id)


@router.delete("/providers/{id}/key", response_model=Provider)
async def remove_provider_key(id: str):
    p = await _provider(id)
    await db.providers.update_one({"id": id}, {"$set": {
        "encrypted_key": None, "key_hint": None, "key_updated_at": None, "status": "not_configured",
        "last_check_ok": None, "last_check_message": None}})
    await log_activity("provider", f"Removed API key for {p['name']}", None, "warning")
    return await _provider(id)


@router.post("/providers/{id}/test", response_model=ProviderTestResult)
async def test_provider(id: str):
    doc = await get_or_404("providers", id, "Provider")
    from lib.common import _fernet
    checked = now_iso()
    if not doc.get("encrypted_key"):
        ok, msg = False, "No API key configured"
    else:
        key = _fernet().decrypt(doc["encrypted_key"].encode()).decode()
        pattern, hint = KEY_PATTERNS[doc["provider_type"]]
        ok = bool(pattern.match(key))
        msg = ("Key format is valid. Live connection test is not enabled yet (placeholder integration)."
               if ok else f"Key format is invalid — expected {hint}")
    await db.providers.update_one({"id": id}, {"$set": {
        "last_checked_at": checked, "last_check_ok": ok, "last_check_message": msg,
        "status": "connected" if ok else ("invalid" if doc.get("encrypted_key") else "not_configured")}})
    await log_activity("provider", f"{doc['name']} key check: {'passed' if ok else 'failed'}", None, "success" if ok else "error")
    return ProviderTestResult(ok=ok, message=msg, checked_at=checked)


@router.patch("/providers/{id}/enabled", response_model=Provider)
async def set_provider_enabled(id: str, body: EnabledUpdate):
    p = await _provider(id)
    await db.providers.update_one({"id": id}, {"$set": {"is_enabled": body.enabled}})
    await log_activity("provider", f"{'Enabled' if body.enabled else 'Disabled'} provider {p['name']}")
    return await _provider(id)
