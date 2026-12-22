// API service layer — every backend call goes through here (relative /api via lib/api).
// Real AI orchestration happens in the backend only; the frontend just reads/writes state.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPatch, apiPost, apiPut, ApiError } from "@/lib/api";
import type {
  Activity, Agent, AgentCreate, Approval, Commit, Execution, Memory, MemoryCreate, Project, ProjectCreate,
  Provider, ProviderTestResult, Settings, Task, TaskCreate, TaskStatus,
} from "@/types";

const qs = (params: Record<string, string | undefined | null>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  return s ? `?${s}` : "";
};

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (typeof body?.detail === "string") return body.detail;
    if (Array.isArray(body?.detail)) {
      const first = body.detail[0] as { loc?: string[]; msg?: string };
      return `${first.loc?.slice(-1)[0] ?? "field"}: ${first.msg ?? "invalid"}`;
    }
    return `Request failed (${err.status})`;
  }
  return "Network error — backend unreachable";
}

export const api = {
  projects: (p: { q?: string; status?: string } = {}) => apiGet<Project[]>(`/projects${qs(p)}`),
  project: (id: string) => apiGet<Project>(`/projects/${id}`),
  createProject: (b: ProjectCreate) => apiPost<Project>("/projects", b),
  updateProject: (id: string, b: ProjectCreate) => apiPut<Project>(`/projects/${id}`, b),
  deleteProject: (id: string) => apiDelete<void>(`/projects/${id}`),
  commits: (id: string) => apiGet<Commit[]>(`/projects/${id}/commits`),

  tasks: (p: { project_id?: string; agent_id?: string } = {}) => apiGet<Task[]>(`/tasks${qs(p)}`),
  createTask: (b: TaskCreate) => apiPost<Task>("/tasks", b),
  updateTask: (id: string, b: TaskCreate) => apiPut<Task>(`/tasks/${id}`, b),
  setTaskStatus: (id: string, status: TaskStatus) => apiPatch<Task>(`/tasks/${id}/status`, { status }),
  deleteTask: (id: string) => apiDelete<void>(`/tasks/${id}`),

  agents: () => apiGet<Agent[]>("/agents"),
  createAgent: (b: AgentCreate) => apiPost<Agent>("/agents", b),
  updateAgent: (id: string, b: AgentCreate) => apiPut<Agent>(`/agents/${id}`, b),
  setAgentEnabled: (id: string, enabled: boolean) => apiPatch<Agent>(`/agents/${id}/enabled`, { enabled }),
  deleteAgent: (id: string) => apiDelete<void>(`/agents/${id}`),

  providers: () => apiGet<Provider[]>("/providers"),
  setProviderKey: (id: string, api_key: string) => apiPut<Provider>(`/providers/${id}/key`, { api_key }),
  removeProviderKey: (id: string) => apiDelete<Provider>(`/providers/${id}/key`),
  testProvider: (id: string) => apiPost<ProviderTestResult>(`/providers/${id}/test`),
  setProviderEnabled: (id: string, enabled: boolean) => apiPatch<Provider>(`/providers/${id}/enabled`, { enabled }),

  executions: (p: { project_id?: string; task_id?: string; agent_id?: string } = {}) => apiGet<Execution[]>(`/executions${qs(p)}`),
  execution: (id: string) => apiGet<Execution>(`/executions/${id}`),
  retryExecution: (id: string) => apiPost<Execution>(`/executions/${id}/retry`),
  reassignExecution: (id: string, agent_id: string) => apiPost<Execution>(`/executions/${id}/reassign`, { agent_id }),
  interruptExecution: (id: string) => apiPost<Execution>(`/executions/${id}/interrupt`),

  memories: (p: { project_id?: string; memory_type?: string; q?: string } = {}) => apiGet<Memory[]>(`/memories${qs(p)}`),
  createMemory: (b: MemoryCreate) => apiPost<Memory>("/memories", b),
  updateMemory: (id: string, b: MemoryCreate) => apiPut<Memory>(`/memories/${id}`, b),
  deleteMemory: (id: string) => apiDelete<void>(`/memories/${id}`),

  approvals: () => apiGet<Approval[]>("/approvals"),
  decideApproval: (id: string, decision: "approved" | "rejected", note: string) =>
    apiPost<Approval>(`/approvals/${id}/decision`, { decision, note }),

  activity: (p: { q?: string; type?: string; project_id?: string } = {}) => apiGet<Activity[]>(`/activity${qs(p)}`),
  settings: () => apiGet<Settings>("/settings"),
  updateSettings: (b: Settings) => apiPut<Settings>("/settings", b),
};

// ---------- Query hooks ----------
export const useProjects = () => useQuery({ queryKey: ["projects"], queryFn: () => api.projects() });
export const useProject = (id: string) => useQuery({ queryKey: ["projects", id], queryFn: () => api.project(id) });
export const useCommits = (id: string) => useQuery({ queryKey: ["commits", id], queryFn: () => api.commits(id) });
export const useTasks = () => useQuery({ queryKey: ["tasks"], queryFn: () => api.tasks() });
export const useAgents = () => useQuery({ queryKey: ["agents"], queryFn: api.agents });
export const useProviders = () => useQuery({ queryKey: ["providers"], queryFn: api.providers });
export const useExecutions = () => useQuery({ queryKey: ["executions"], queryFn: () => api.executions() });
export const useExecution = (id: string) => useQuery({ queryKey: ["executions", id], queryFn: () => api.execution(id) });
export const useMemories = () => useQuery({ queryKey: ["memories"], queryFn: () => api.memories() });
export const useApprovals = () => useQuery({ queryKey: ["approvals"], queryFn: api.approvals });
export const useActivity = () => useQuery({ queryKey: ["activity"], queryFn: () => api.activity() });
export const useSettings = () => useQuery({ queryKey: ["settings"], queryFn: api.settings });

/** Mutation that invalidates the given keys (plus activity, which nearly every write appends to). */
export function useApiMutation<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>, keys: string[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      for (const k of [...keys, "activity"]) qc.invalidateQueries({ queryKey: [k] });
    },
  });
}

/** Lookup helpers built from list queries. */
export function useLookups() {
  const projects = useProjects().data ?? [];
  const agents = useAgents().data ?? [];
  const providers = useProviders().data ?? [];
  const tasks = useTasks().data ?? [];
  const byId = <T extends { id: string }>(arr: T[]) => Object.fromEntries(arr.map((x) => [x.id, x])) as Record<string, T>;
  return { projects, agents, providers, tasks, projectMap: byId(projects), agentMap: byId(agents), providerMap: byId(providers), taskMap: byId(tasks) };
}
