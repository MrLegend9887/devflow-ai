"""DevFlow AI domain models (Pydantic v2). Mirrored by frontend/src/types/index.ts — keep in sync."""
import uuid
from typing import Literal, Optional

from pydantic import BaseModel, Field

from lib.dates import now_iso


def new_id() -> str:
    return str(uuid.uuid4())


ProjectStatus = Literal["active", "paused", "archived"]
Priority = Literal["low", "medium", "high", "critical"]
TaskStatus = Literal["pending", "queued", "running", "blocked", "failed", "completed", "cancelled"]
AgentStatus = Literal["available", "busy", "offline", "error"]
ProviderType = Literal["anthropic", "google", "openai", "mock"]
ExecutionStatus = Literal["queued", "running", "completed", "failed", "interrupted"]
ProviderStatus = Literal["connected", "not_configured", "invalid", "simulated"]
MemoryType = Literal["instruction", "documentation", "execution", "decision"]
RiskLevel = Literal["low", "medium", "high", "critical"]
ApprovalStatus = Literal["pending", "approved", "rejected"]
ApprovalAction = Literal["file_deletion", "dependency_install", "env_change", "db_migration", "git_push", "deployment"]


# ---------- Projects ----------
class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=500)
    repository_url: str = Field(default="", max_length=300)
    local_path: str = Field(default="", max_length=300)
    languages: list[str] = []
    frameworks: list[str] = []
    status: ProjectStatus = "active"


class Project(ProjectCreate):
    id: str = Field(default_factory=new_id)
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)
    # computed on read
    total_tasks: int = 0
    active_tasks: int = 0
    completed_tasks: int = 0
    progress: int = 0


class Commit(BaseModel):
    id: str = Field(default_factory=new_id)
    project_id: str
    sha: str
    message: str
    author: str
    branch: str
    additions: int = 0
    deletions: int = 0
    created_at: str = Field(default_factory=now_iso)


# ---------- Tasks ----------
class TaskCreate(BaseModel):
    project_id: str
    title: str = Field(min_length=3, max_length=140)
    description: str = Field(default="", max_length=2000)
    priority: Priority = "medium"
    status: TaskStatus = "pending"
    provider_id: Optional[str] = None
    assigned_agent_id: Optional[str] = None
    completion_criteria: list[str] = []
    dependencies: list[str] = []


class Task(TaskCreate):
    id: str = Field(default_factory=new_id)
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


# ---------- Agents ----------
class AgentCreate(BaseModel):
    provider_id: str
    name: str = Field(min_length=2, max_length=60)
    model: str = Field(min_length=1, max_length=80)
    capabilities: list[str] = []
    enabled: bool = True


class Agent(AgentCreate):
    id: str = Field(default_factory=new_id)
    status: AgentStatus = "available"
    success_rate: float = 0.0
    total_executions: int = 0
    current_task_id: Optional[str] = None
    last_activity: str = Field(default_factory=now_iso)
    created_at: str = Field(default_factory=now_iso)


class EnabledUpdate(BaseModel):
    enabled: bool


# ---------- Providers ----------
class Provider(BaseModel):
    id: str = Field(default_factory=new_id)
    name: str
    provider_type: ProviderType
    description: str = ""
    models: list[str] = []
    is_enabled: bool = True
    status: ProviderStatus = "not_configured"
    key_hint: Optional[str] = None
    key_updated_at: Optional[str] = None
    last_checked_at: Optional[str] = None
    last_check_ok: Optional[bool] = None
    last_check_message: Optional[str] = None
    integration_mode: Literal["placeholder", "live", "simulated"] = "placeholder"
    created_at: str = Field(default_factory=now_iso)


class ProviderKeyUpdate(BaseModel):
    api_key: str = Field(min_length=8, max_length=300)


class ProviderTestResult(BaseModel):
    ok: bool
    message: str
    checked_at: str
    mode: Literal["live", "simulated"] = "live"


# ---------- Executions ----------
class LogLine(BaseModel):
    ts: str
    level: Literal["debug", "info", "warn", "error", "success"]
    message: str


class TimelineEvent(BaseModel):
    ts: str
    label: str
    state: Literal["done", "active", "failed", "pending"]


class GitChange(BaseModel):
    file: str
    change_type: Literal["added", "modified", "deleted"]
    additions: int = 0
    deletions: int = 0


class Handover(BaseModel):
    completed_work: list[str] = []
    unfinished_work: list[str] = []
    git_state: str = ""
    errors: list[str] = []
    next_step: str = ""


class Execution(BaseModel):
    id: str = Field(default_factory=new_id)
    short_id: str = ""
    task_id: str
    project_id: str
    agent_id: Optional[str] = None
    provider_id: Optional[str] = None
    attempt_number: int = 1
    status: ExecutionStatus = "queued"
    started_at: str = Field(default_factory=now_iso)
    completed_at: Optional[str] = None
    error_message: Optional[str] = None
    result_summary: Optional[str] = None
    logs: list[LogLine] = []
    timeline: list[TimelineEvent] = []
    git_changes: list[GitChange] = []
    handover: Optional[Handover] = None
    is_sample: bool = False


class ReassignRequest(BaseModel):
    agent_id: str


# ---------- Memory ----------
class MemoryCreate(BaseModel):
    project_id: str
    memory_type: MemoryType
    title: str = Field(min_length=3, max_length=140)
    content: str = Field(min_length=1, max_length=8000)
    rationale: str = Field(default="", max_length=4000)
    alternatives: list[str] = []
    tags: list[str] = []


class Memory(MemoryCreate):
    id: str = Field(default_factory=new_id)
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)


# ---------- Approvals ----------
class Approval(BaseModel):
    id: str = Field(default_factory=new_id)
    project_id: str
    agent_id: Optional[str] = None
    task_id: Optional[str] = None
    action_type: ApprovalAction
    title: str
    description: str
    risk: RiskLevel
    status: ApprovalStatus = "pending"
    details: str = ""
    decision_note: str = ""
    created_at: str = Field(default_factory=now_iso)
    decided_at: Optional[str] = None


class ApprovalDecision(BaseModel):
    decision: Literal["approved", "rejected"]
    note: str = Field(default="", max_length=500)


# ---------- Activity ----------
ActivityType = Literal["project", "task", "assignment", "execution", "provider", "memory", "approval", "git", "agent", "settings"]


class Activity(BaseModel):
    id: str = Field(default_factory=new_id)
    type: ActivityType
    message: str
    actor: str = "Developer"
    project_id: Optional[str] = None
    severity: Literal["info", "success", "warning", "error"] = "info"
    created_at: str = Field(default_factory=now_iso)


# ---------- Settings ----------
class ApprovalPolicy(BaseModel):
    file_deletion: bool = True
    dependency_install: bool = True
    env_change: bool = True
    db_migration: bool = True
    git_push: bool = True
    deployment: bool = True


class NotificationSettings(BaseModel):
    execution_failed: bool = True
    approval_requested: bool = True
    provider_errors: bool = True
    daily_digest: bool = False


class GitSettings(BaseModel):
    default_branch: str = "main"
    branch_prefix: str = "devflow/"
    use_worktrees: bool = True
    one_writer_per_workspace: bool = True
    require_review_before_merge: bool = True


class Settings(BaseModel):
    profile_name: str = Field(default="Developer", min_length=1, max_length=60)
    profile_email: str = Field(default="developer@devflow.local", max_length=120)
    workspace_name: str = Field(default="DevFlow Workspace", min_length=1, max_length=80)
    timezone: str = "UTC"
    default_provider_type: ProviderType = "anthropic"
    fallback_provider_type: Optional[ProviderType] = "openai"
    max_retries: int = Field(default=3, ge=0, le=10)
    backoff_base_seconds: int = Field(default=15, ge=1, le=600)
    restrict_fs_to_projects: bool = True
    allow_shell_commands: bool = False
    approvals: ApprovalPolicy = ApprovalPolicy()
    notifications: NotificationSettings = NotificationSettings()
    git: GitSettings = GitSettings()
