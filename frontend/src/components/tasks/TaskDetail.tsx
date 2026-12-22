import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, Link2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { KeyVal, ProviderLogo, SelectField, StatusPill } from "@/components/common/ui-kit";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { EXEC_STATUS, fmtDate, PRIORITY, TASK_STATUS, timeAgo } from "@/lib/format";
import { api, errorMessage, useApiMutation, useExecutions, useLookups } from "@/lib/services";
import type { Task, TaskStatus } from "@/types";

export function TaskCard({ task: t, onOpen }: { task: Task; onOpen: () => void }) {
  const { projectMap, agentMap, providerMap } = useLookups();
  const agent = t.assigned_agent_id ? agentMap[t.assigned_agent_id] : undefined;
  const provider = agent ? providerMap[agent.provider_id] : t.provider_id ? providerMap[t.provider_id] : undefined;
  const pr = PRIORITY[t.priority];
  return (
    <button data-testid={`task-card-${t.id}`} onClick={onOpen}
      className="df-enter w-full rounded-md border border-border bg-card p-3 text-left transition-[border-color,transform] duration-150 hover:-translate-y-[1px] hover:border-[#3F3F46]">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] text-[#71717A]">{projectMap[t.project_id]?.name ?? "—"}</span>
        <StatusPill tone={pr.tone} label={pr.label} />
      </div>
      <p className="mt-1.5 text-[13px] font-medium leading-snug">{t.title}</p>
      <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-[#71717A]">
        <span className="flex min-w-0 items-center gap-1.5">
          <ProviderLogo type={provider?.provider_type} size={16} />
          <span className="truncate">{agent?.name ?? "Unassigned"}</span>
        </span>
        <span className="flex items-center gap-2 font-mono">
          {t.dependencies.length > 0 && <span className="flex items-center gap-0.5"><Link2 className="size-3" />{t.dependencies.length}</span>}
          {fmtDate(t.created_at).replace(/, \d{4}/, "")}
        </span>
      </div>
    </button>
  );
}

export function TaskDetailSheet({ task, onClose }: { task: Task | undefined; onClose: () => void }) {
  const { projectMap, agentMap, providerMap, taskMap } = useLookups();
  const executions = (useExecutions().data ?? []).filter((e) => e.task_id === task?.id);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const setStatus = useApiMutation(({ id, s }: { id: string; s: TaskStatus }) => api.setTaskStatus(id, s), ["tasks", "projects"]);
  const del = useApiMutation((id: string) => api.deleteTask(id), ["tasks", "projects"]);
  if (!task) return null;
  const agent = task.assigned_agent_id ? agentMap[task.assigned_agent_id] : undefined;
  const provider = task.provider_id ? providerMap[task.provider_id] : agent ? providerMap[agent.provider_id] : undefined;

  return (
    <>
      <Sheet open={!!task} onOpenChange={(o) => !o && onClose()}>
        <SheetContent data-testid="task-detail-panel" className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader className="border-b border-border">
            <div className="flex items-center gap-2">
              <StatusPill tone={TASK_STATUS[task.status].tone} label={TASK_STATUS[task.status].label} />
              <StatusPill tone={PRIORITY[task.priority].tone} label={PRIORITY[task.priority].label} />
            </div>
            <SheetTitle data-testid="task-detail-title" className="text-[16px]">{task.title}</SheetTitle>
            <SheetDescription>{task.description || "No description"}</SheetDescription>
          </SheetHeader>
          <div className="space-y-6 px-4 pb-6">
            <div className="flex flex-wrap gap-2">
              <div className="w-44">
                <SelectField testId="task-detail-status-select" value={task.status}
                  onChange={(v) => setStatus.mutate({ id: task.id, s: v as TaskStatus }, { onSuccess: () => toast.success(`Moved to ${TASK_STATUS[v as TaskStatus].label}`), onError: (e) => toast.error(errorMessage(e)) })}
                  options={Object.entries(TASK_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
              </div>
              <Button data-testid="task-detail-edit-button" variant="outline" onClick={() => setEditing(true)}><Pencil className="size-3.5" />Edit</Button>
              <Button data-testid="task-detail-delete-button" variant="outline" className="text-[#F87171]" onClick={() => setConfirmDelete(true)}><Trash2 className="size-3.5" />Delete</Button>
            </div>
            <div className="divide-y divide-border rounded-md border border-border px-3">
              <KeyVal k="Project" v={<Link className="hover:text-[#C4B5FD]" to={`/projects/${task.project_id}`}>{projectMap[task.project_id]?.name ?? "—"}</Link>} />
              <KeyVal k="Provider" v={<span className="inline-flex items-center gap-1.5"><ProviderLogo type={provider?.provider_type} size={16} />{provider?.name ?? "Any"}</span>} />
              <KeyVal k="Agent" v={agent ? `${agent.name} · ${agent.model}` : "Unassigned"} />
              <KeyVal k="Created" v={fmtDate(task.created_at)} mono />
              <KeyVal k="Updated" v={timeAgo(task.updated_at)} mono />
            </div>
            <section>
              <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[#71717A]">Completion criteria</h3>
              <ul data-testid="task-detail-criteria" className="space-y-1.5">
                {task.completion_criteria.map((c) => (
                  <li key={c} className="flex gap-2 text-[13px]">
                    {task.status === "completed" ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#22C55E]" /> : <Circle className="mt-0.5 size-3.5 shrink-0 text-[#52525B]" />}
                    {c}
                  </li>
                ))}
                {task.completion_criteria.length === 0 && <li className="text-[12px] text-[#F59E0B]">No completion criteria defined</li>}
              </ul>
            </section>
            <section>
              <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[#71717A]">Dependencies</h3>
              {task.dependencies.length === 0 ? <p className="text-[12px] text-[#71717A]">None</p> : (
                <ul className="space-y-1.5">
                  {task.dependencies.map((d) => taskMap[d] && (
                    <li key={d} className="flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-1.5 text-[13px]">
                      <span className="truncate">{taskMap[d].title}</span>
                      <StatusPill tone={TASK_STATUS[taskMap[d].status].tone} label={TASK_STATUS[taskMap[d].status].label} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section>
              <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[#71717A]">Execution history</h3>
              {executions.length === 0 ? <p data-testid="task-detail-no-executions" className="text-[12px] text-[#71717A]">No execution attempts yet.</p> : (
                <ul data-testid="task-detail-executions" className="space-y-1.5">
                  {executions.map((e) => (
                    <li key={e.id}>
                      <Link to={`/executions/${e.id}`} data-testid={`task-detail-execution-${e.id}`} className="flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-2 text-[12px] transition-colors hover:border-[#3F3F46]">
                        <span className="font-mono text-[#C4B5FD]">{e.short_id} <span className="text-[#52525B]">#{e.attempt_number}</span></span>
                        <span className="font-mono text-[#71717A]">{timeAgo(e.started_at)}</span>
                        <StatusPill tone={EXEC_STATUS[e.status].tone} label={EXEC_STATUS[e.status].label} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </SheetContent>
      </Sheet>
      {editing && <TaskFormDialog open={editing} onOpenChange={setEditing} task={task} />}
      <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} destructive title="Delete task?" testId="delete-task-dialog"
        description={`"${task.title}" will be removed. Its execution history is kept.`} confirmLabel="Delete task" pending={del.isPending}
        onConfirm={() => del.mutate(task.id, { onSuccess: () => { toast.success("Task deleted"); setConfirmDelete(false); onClose(); }, onError: (e) => toast.error(errorMessage(e)) })} />
    </>
  );
}
