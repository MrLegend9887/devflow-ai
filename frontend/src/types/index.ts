/* DevFlow AI frontend domain types.
   Mirrored from backend/models/domain.py.
*/

// ---------- Enums and unions ----------

export type ProjectStatus = "active" | "paused" | "archived";

export type Priority = "low" | "medium" | "high" | "critical";

export type TaskStatus =
  | "pending"
  | "queued"
  | "running"
  | "blocked"
  | "failed"
  | "completed"
  | "cancelled";

export type AgentStatus = "available" | "busy" | "offline" | "error";

export type ProviderType = "anthropic" | "google" | "openai" | "mock";

export type ProviderStatus = "connected" | "not_configured" | "invalid" | "simulated";

export type ExecutionStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "interrupted";

export type MemoryType =
  | "instruction"
  | "documentation"
  | "execution"
  | "decision";

export type RiskLevel = "low" | "medium" | "high" | "critical";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export type ApprovalAction =
  | "file_deletion"
  | "dependency_install"
  | "env_change"
  | "db_migration"
  | "git_push"
  | "deployment";

export type ActivityType =
  | "project"
  | "task"
  | "assignment"
  | "execution"
  | "provider"
  | "memory"
  | "approval"
  | "git"
  | "agent"
  | "settings";

// ---------- Projects ----------

export interface ProjectCreate {
  name: string;
  description: string;
  repository_url: string;
  local_path: string;
  languages: string[];
  frameworks: string[];
  status: ProjectStatus;
}

export interface Project extends ProjectCreate {
  id: string;
  created_at: string;
  updated_at: string;
  total_tasks: number;
  active_tasks: number;
  completed_tasks: number;
  progress: number;
}

export interface Commit {
  id: string;
  project_id: string;
  sha: string;
  message: string;
  author: string;
  branch: string;
  additions: number;
  deletions: number;
  created_at: string;
}

// ---------- Tasks ----------

export interface TaskCreate {
  project_id: string;
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  provider_id: string | null;
  assigned_agent_id: string | null;
  completion_criteria: string[];
  dependencies: string[];
}

export interface Task extends TaskCreate {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface TaskStatusUpdate {
  status: TaskStatus;
}

// ---------- Agents ----------

export interface AgentCreate {
  provider_id: string;
  name: string;
  model: string;
  capabilities: string[];
  enabled: boolean;
}

export interface Agent extends AgentCreate {
  id: string;
  status: AgentStatus;
  success_rate: number;
  total_executions: number;
  current_task_id: string | null;
  last_activity: string;
  created_at: string;
}

// ---------- Providers ----------

export interface Provider {
  id: string;
  name: string;
  provider_type: ProviderType;
  description: string;
  models: string[];
  is_enabled: boolean;
  status: ProviderStatus;
  key_hint: string | null;
  key_updated_at: string | null;
  last_checked_at: string | null;
  last_check_ok: boolean | null;
  last_check_message: string | null;
  integration_mode: "placeholder" | "live" | "simulated";
  created_at: string;
}

export interface ProviderTestResult {
  ok: boolean;
  message: string;
  checked_at: string;
  mode: "live" | "simulated";
}

// ---------- Executions ----------

export interface LogLine {
  ts: string;
  level: "debug" | "info" | "warn" | "error" | "success";
  message: string;
}

export interface TimelineEvent {
  ts: string;
  label: string;
  state: "done" | "active" | "failed" | "pending";
}

export interface GitChange {
  file: string;
  change_type: "added" | "modified" | "deleted";
  additions: number;
  deletions: number;
}

export interface Handover {
  completed_work: string[];
  unfinished_work: string[];
  git_state: string;
  errors: string[];
  next_step: string;
}

export interface Execution {
  id: string;
  short_id: string;
  task_id: string;
  project_id: string;
  agent_id: string | null;
  provider_id: string | null;
  attempt_number: number;
  status: ExecutionStatus;
  started_at: string;
  completed_at: string | null;
  error_message: string | null;
  result_summary: string | null;
  logs: LogLine[];
  timeline: TimelineEvent[];
  git_changes: GitChange[];
  handover: Handover | null;
  is_sample: boolean;
}

// ---------- Memory ----------

export interface MemoryCreate {
  project_id: string;
  memory_type: MemoryType;
  title: string;
  content: string;
  rationale: string;
  alternatives: string[];
  tags: string[];
}

export interface Memory extends MemoryCreate {
  id: string;
  created_at: string;
  updated_at: string;
}

// ---------- Approvals ----------

export interface Approval {
  id: string;
  project_id: string;
  agent_id: string | null;
  task_id: string | null;
  action_type: ApprovalAction;
  title: string;
  description: string;
  risk: RiskLevel;
  status: ApprovalStatus;
  details: string;
  decision_note: string;
  created_at: string;
  decided_at: string | null;
}

export interface ApprovalDecision {
  decision: "approved" | "rejected";
  note: string;
}

// ---------- Activity ----------

export interface Activity {
  id: string;
  type: ActivityType;
  message: string;
  actor: string;
  project_id: string | null;
  severity: "info" | "success" | "warning" | "error";
  created_at: string;
}

// ---------- Settings ----------

export interface ApprovalPolicy {
  file_deletion: boolean;
  dependency_install: boolean;
  env_change: boolean;
  db_migration: boolean;
  git_push: boolean;
  deployment: boolean;
}

export interface NotificationSettings {
  execution_failed: boolean;
  approval_requested: boolean;
  provider_errors: boolean;
  daily_digest: boolean;
}

export interface GitSettings {
  default_branch: string;
  branch_prefix: string;
  use_worktrees: boolean;
  one_writer_per_workspace: boolean;
  require_review_before_merge: boolean;
}

export interface Settings {
  profile_name: string;
  profile_email: string;
  workspace_name: string;
  timezone: string;
  default_provider_type: ProviderType;
  fallback_provider_type: ProviderType | null;
  max_retries: number;
  backoff_base_seconds: number;
  restrict_fs_to_projects: boolean;
  allow_shell_commands: boolean;
  approvals: ApprovalPolicy;
  notifications: NotificationSettings;
  git: GitSettings;
}
