import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/common/ui-kit";
import { Field } from "@/components/common/Field";
import { PRIORITY, TASK_STATUS } from "@/lib/format";
import { api, errorMessage, useApiMutation, useLookups } from "@/lib/services";
import type { Priority, Task, TaskCreate, TaskStatus } from "@/types";

const NONE = "__none";

export function TaskFormDialog({ open, onOpenChange, task, defaultProjectId }: { open: boolean; onOpenChange: (o: boolean) => void; task?: Task; defaultProjectId?: string }) {
  const { projects, providers, agents, tasks } = useLookups();
  const [f, setF] = useState<TaskCreate>(() => task ?? {
    project_id: defaultProjectId ?? "", title: "", description: "", priority: "medium", status: "pending",
    provider_id: null, assigned_agent_id: null, completion_criteria: [], dependencies: [],
  });
  const [criteria, setCriteria] = useState((task?.completion_criteria ?? []).join("\n"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useApiMutation((b: TaskCreate) => (task ? api.updateTask(task.id, b) : api.createTask(b)), ["tasks", "projects"]);

  const agentOptions = useMemo(() => agents.filter((a) => a.enabled && (!f.provider_id || a.provider_id === f.provider_id)), [agents, f.provider_id]);
  const depOptions = tasks.filter((t) => t.project_id === f.project_id && t.id !== task?.id);

  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.project_id) e.project = "Select a project";
    if (f.title.trim().length < 3) e.title = "Title must be at least 3 characters";
    const crit = criteria.split("\n").map((s) => s.trim()).filter(Boolean);
    if (crit.length === 0) e.criteria = "Every task needs at least one completion criterion";
    setErrors(e);
    if (Object.keys(e).length) return;
    save.mutate({ ...f, title: f.title.trim(), completion_criteria: crit }, {
      onSuccess: () => { toast.success(task ? "Task updated" : "Task created"); onOpenChange(false); },
      onError: (err) => toast.error(errorMessage(err)),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="task-form-dialog" className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{task ? "Edit task" : "Create task"}</DialogTitle>
          <DialogDescription>Every task needs a clear objective and completion criteria that can be verified.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <Field label="Title" error={errors.title}>
            <Input data-testid="task-form-title-input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Implement rate limiting on /api/login" />
          </Field>
          <Field label="Description">
            <Textarea data-testid="task-form-description-input" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Objective and relevant context" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project" error={errors.project}>
              <SelectField testId="task-form-project-select" value={f.project_id} placeholder="Select project"
                onChange={(v) => setF({ ...f, project_id: v, dependencies: [] })} options={projects.map((p) => ({ value: p.id, label: p.name }))} />
            </Field>
            <Field label="Priority">
              <SelectField testId="task-form-priority-select" value={f.priority} onChange={(v) => setF({ ...f, priority: v as Priority })}
                options={Object.entries(PRIORITY).map(([value, p]) => ({ value, label: p.label }))} />
            </Field>
            <Field label="Assigned provider">
              <SelectField testId="task-form-provider-select" value={f.provider_id ?? NONE}
                onChange={(v) => setF({ ...f, provider_id: v === NONE ? null : v, assigned_agent_id: null })}
                options={[{ value: NONE, label: "Any provider" }, ...providers.map((p) => ({ value: p.id, label: p.name }))]} />
            </Field>
            <Field label="Assigned agent">
              <SelectField testId="task-form-agent-select" value={f.assigned_agent_id ?? NONE}
                onChange={(v) => setF({ ...f, assigned_agent_id: v === NONE ? null : v })}
                options={[{ value: NONE, label: "Unassigned" }, ...agentOptions.map((a) => ({ value: a.id, label: `${a.name} · ${a.model}` }))]} />
            </Field>
            {task && (
              <Field label="Status">
                <SelectField testId="task-form-status-select" value={f.status} onChange={(v) => setF({ ...f, status: v as TaskStatus })}
                  options={Object.entries(TASK_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
              </Field>
            )}
          </div>
          <Field label="Completion criteria" error={errors.criteria} hint="One criterion per line">
            <Textarea data-testid="task-form-criteria-input" rows={3} className="font-mono text-[12px]" value={criteria} onChange={(e) => setCriteria(e.target.value)} placeholder={"Tests pass\nNo new lint warnings"} />
          </Field>
          {f.project_id && depOptions.length > 0 && (
            <Field label="Dependencies" hint="This task waits for the selected tasks">
              <div data-testid="task-form-dependencies" className="max-h-36 space-y-1 overflow-y-auto rounded-md border border-border p-2">
                {depOptions.map((t) => (
                  <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-[13px] hover:bg-accent">
                    <Checkbox data-testid={`task-form-dependency-${t.id}`} checked={f.dependencies.includes(t.id)}
                      onCheckedChange={(c) => setF({ ...f, dependencies: c ? [...f.dependencies, t.id] : f.dependencies.filter((d) => d !== t.id) })} />
                    <span className="truncate">{t.title}</span>
                    <span className="ml-auto font-mono text-[10px] text-[#71717A]">{t.status}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}
        </div>
        <DialogFooter>
          <Button data-testid="task-form-cancel-button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button data-testid="task-form-submit-button" onClick={submit} disabled={save.isPending}>{save.isPending ? "Saving…" : task ? "Save changes" : "Create task"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
