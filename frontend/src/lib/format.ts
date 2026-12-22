import { formatDistanceToNowStrict, format } from "date-fns";
import type { AgentStatus, ApprovalAction, ExecutionStatus, MemoryType, Priority, ProjectStatus, RiskLevel, TaskStatus } from "@/types";

export const timeAgo = (iso?: string | null) => (iso ? `${formatDistanceToNowStrict(new Date(iso))} ago` : "—");
export const fmtDate = (iso?: string | null) => (iso ? format(new Date(iso), "MMM d, yyyy") : "—");
export const fmtDateTime = (iso?: string | null) => (iso ? format(new Date(iso), "MMM d, HH:mm") : "—");
export const fmtTime = (iso: string) => format(new Date(iso), "HH:mm:ss");

export function duration(start: string, end?: string | null): string {
  const ms = (end ? new Date(end).getTime() : Date.now()) - new Date(start).getTime();
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export const splitList = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);

export type Tone = "violet" | "slate" | "zinc" | "amber" | "red" | "green" | "dim";

export const TONES: Record<Tone, { bg: string; text: string; dot: string; border: string }> = {
  violet: { bg: "#1E1838", text: "#C4B5FD", dot: "#8B5CF6", border: "#4C1D95" },
  slate: { bg: "#1C1C24", text: "#CBD5E1", dot: "#94A3B8", border: "#334155" },
  zinc: { bg: "#18181B", text: "#A1A1AA", dot: "#71717A", border: "#27272A" },
  amber: { bg: "#2A1D0B", text: "#FCD34D", dot: "#F59E0B", border: "#713F12" },
  red: { bg: "#2D1214", text: "#FCA5A5", dot: "#EF4444", border: "#7F1D1D" },
  green: { bg: "#0D2818", text: "#86EFAC", dot: "#22C55E", border: "#14532D" },
  dim: { bg: "#18181B", text: "#71717A", dot: "#52525B", border: "#27272A" },
};

export const TASK_STATUS: Record<TaskStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "zinc" },
  queued: { label: "Queued", tone: "slate" },
  running: { label: "Running", tone: "violet" },
  blocked: { label: "Blocked", tone: "amber" },
  failed: { label: "Failed", tone: "red" },
  completed: { label: "Completed", tone: "green" },
  cancelled: { label: "Cancelled", tone: "dim" },
};
export const KANBAN_COLUMNS: TaskStatus[] = ["pending", "queued", "running", "blocked", "failed", "completed"];

export const EXEC_STATUS: Record<ExecutionStatus, { label: string; tone: Tone }> = {
  queued: { label: "Queued", tone: "slate" },
  running: { label: "Running", tone: "violet" },
  completed: { label: "Completed", tone: "green" },
  failed: { label: "Failed", tone: "red" },
  interrupted: { label: "Interrupted", tone: "amber" },
};

export const AGENT_STATUS: Record<AgentStatus, { label: string; tone: Tone }> = {
  available: { label: "Available", tone: "green" },
  busy: { label: "Busy", tone: "violet" },
  offline: { label: "Offline", tone: "dim" },
  error: { label: "Error", tone: "red" },
};

export const PROJECT_STATUS: Record<ProjectStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "green" },
  paused: { label: "Paused", tone: "amber" },
  archived: { label: "Archived", tone: "dim" },
};

export const PRIORITY: Record<Priority, { label: string; tone: Tone }> = {
  low: { label: "Low", tone: "zinc" },
  medium: { label: "Medium", tone: "slate" },
  high: { label: "High", tone: "amber" },
  critical: { label: "Critical", tone: "red" },
};
export const RISK: Record<RiskLevel, { label: string; tone: Tone }> = PRIORITY;

export const MEMORY_TYPES: Record<MemoryType, { label: string; short: string }> = {
  instruction: { label: "Project Instructions", short: "Instruction" },
  documentation: { label: "Project Documentation", short: "Documentation" },
  execution: { label: "Execution Memory", short: "Execution" },
  decision: { label: "Architectural Decisions", short: "Decision" },
};

export const APPROVAL_ACTIONS: Record<ApprovalAction, string> = {
  file_deletion: "File deletion",
  dependency_install: "Dependency install",
  env_change: "Environment change",
  db_migration: "Database migration",
  git_push: "Git push",
  deployment: "Deployment",
};
