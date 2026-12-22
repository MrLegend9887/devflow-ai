import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { SelectField, Tag } from "@/components/common/ui-kit";
import { Field } from "@/components/common/Field";
import { fmtDate, MEMORY_TYPES, splitList } from "@/lib/format";
import { api, errorMessage, useApiMutation, useLookups } from "@/lib/services";
import type { Memory, MemoryCreate, MemoryType } from "@/types";

export function MemoryFormDialog({ open, onOpenChange, memory, defaults }: { open: boolean; onOpenChange: (o: boolean) => void; memory?: Memory; defaults?: Partial<MemoryCreate> }) {
  const { projects } = useLookups();
  const [f, setF] = useState<MemoryCreate>(() => memory ?? {
    project_id: "", memory_type: "instruction", title: "", content: "", rationale: "", alternatives: [], tags: [], ...defaults,
  });
  const [alts, setAlts] = useState((memory?.alternatives ?? []).join("\n"));
  const [tags, setTags] = useState((memory?.tags ?? []).join(", "));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useApiMutation((b: MemoryCreate) => (memory ? api.updateMemory(memory.id, b) : api.createMemory(b)), ["memories"]);
  const isDecision = f.memory_type === "decision";

  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.project_id) e.project = "Select a project";
    if (f.title.trim().length < 3) e.title = "Title must be at least 3 characters";
    if (!f.content.trim()) e.content = isDecision ? "Describe the decision" : "Content is required";
    if (isDecision && !f.rationale.trim()) e.rationale = "Decisions require a rationale";
    setErrors(e);
    if (Object.keys(e).length) return;
    const body = { ...f, title: f.title.trim(), alternatives: isDecision ? alts.split("\n").map((s) => s.trim()).filter(Boolean) : [], tags: splitList(tags), rationale: isDecision ? f.rationale : "" };
    save.mutate(body, {
      onSuccess: () => { toast.success(memory ? "Memory updated" : "Memory saved"); onOpenChange(false); },
      onError: (err) => toast.error(errorMessage(err)),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="memory-form-dialog" className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{memory ? "Edit memory" : "Add memory"}</DialogTitle>
          <DialogDescription>Stored in DevFlow, separate from any AI conversation. Every future agent session loads it.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project" error={errors.project}>
              <SelectField testId="memory-form-project-select" value={f.project_id} placeholder="Select project" onChange={(v) => setF({ ...f, project_id: v })}
                options={projects.map((p) => ({ value: p.id, label: p.name }))} />
            </Field>
            <Field label="Memory type">
              <SelectField testId="memory-form-type-select" value={f.memory_type} onChange={(v) => setF({ ...f, memory_type: v as MemoryType })}
                options={Object.entries(MEMORY_TYPES).map(([value, m]) => ({ value, label: m.short }))} />
            </Field>
          </div>
          <Field label={isDecision ? "Decision title" : "Title"} error={errors.title}>
            <Input data-testid="memory-form-title-input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={isDecision ? "ADR-005: Use Redis for rate limiting" : "Testing conventions"} />
          </Field>
          <Field label={isDecision ? "Decision" : "Content"} error={errors.content}>
            <Textarea data-testid="memory-form-content-input" rows={4} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} />
          </Field>
          {isDecision && (
            <>
              <Field label="Rationale" error={errors.rationale}>
                <Textarea data-testid="memory-form-rationale-input" rows={3} value={f.rationale} onChange={(e) => setF({ ...f, rationale: e.target.value })} />
              </Field>
              <Field label="Alternatives considered" hint="One per line">
                <Textarea data-testid="memory-form-alternatives-input" rows={3} value={alts} onChange={(e) => setAlts(e.target.value)} />
              </Field>
            </>
          )}
          <Field label="Tags" hint="Comma separated">
            <Input data-testid="memory-form-tags-input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="security, style" />
          </Field>
        </div>
        <DialogFooter>
          <Button data-testid="memory-form-cancel-button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button data-testid="memory-form-submit-button" onClick={submit} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save memory"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function MemoryCard({ memory: m, projectName }: { memory: Memory; projectName?: string }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const del = useApiMutation((id: string) => api.deleteMemory(id), ["memories"]);
  return (
    <article data-testid={`memory-card-${m.id}`} className="df-enter group rounded-lg border border-border bg-card p-4 transition-colors hover:border-[#3F3F46]">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] text-[#71717A]">{MEMORY_TYPES[m.memory_type].short} · {projectName ?? "—"} · {fmtDate(m.created_at)}</p>
          <h3 className="mt-1 text-[14px] font-medium">{m.title}</h3>
        </div>
        <div className="flex gap-1 opacity-70 transition-opacity group-hover:opacity-100">
          <Button data-testid={`memory-edit-button-${m.id}`} size="icon-sm" variant="ghost" onClick={() => setEditing(true)} aria-label="Edit"><Pencil className="size-3.5" /></Button>
          <Button data-testid={`memory-delete-button-${m.id}`} size="icon-sm" variant="ghost" onClick={() => setDeleting(true)} aria-label="Delete"><Trash2 className="size-3.5 text-[#F87171]" /></Button>
        </div>
      </header>
      {m.memory_type === "decision" ? (
        <dl className="mt-3 grid gap-3 text-[13px] md:grid-cols-3">
          <div><dt className="mb-1 text-[11px] uppercase tracking-wide text-[#71717A]">Decision</dt><dd className="leading-relaxed text-[#D4D4D8]">{m.content}</dd></div>
          <div><dt className="mb-1 text-[11px] uppercase tracking-wide text-[#71717A]">Rationale</dt><dd className="leading-relaxed text-[#D4D4D8]">{m.rationale}</dd></div>
          <div>
            <dt className="mb-1 text-[11px] uppercase tracking-wide text-[#71717A]">Alternatives considered</dt>
            <dd><ul className="space-y-1">{m.alternatives.map((a) => <li key={a} className="text-[#A1A1AA] before:mr-1.5 before:text-[#52525B] before:content-['—']">{a}</li>)}{m.alternatives.length === 0 && <li className="text-[#52525B]">None recorded</li>}</ul></dd>
          </div>
        </dl>
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-[#A1A1AA]">{m.content}</p>
      )}
      {m.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{m.tags.map((t) => <Tag key={t} mono>#{t}</Tag>)}</div>}
      {editing && <MemoryFormDialog open={editing} onOpenChange={setEditing} memory={m} />}
      <ConfirmDialog open={deleting} onOpenChange={setDeleting} destructive title="Delete memory?" testId="delete-memory-dialog"
        description={`"${m.title}" will no longer be loaded into agent context.`} confirmLabel="Delete" pending={del.isPending}
        onConfirm={() => del.mutate(m.id, { onSuccess: () => { toast.success("Memory deleted"); setDeleting(false); }, onError: (e) => toast.error(errorMessage(e)) })} />
    </article>
  );
}
