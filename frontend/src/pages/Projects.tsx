import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LayoutGrid, List, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState, PageHeader, ProgressBar, QueryRegion, SelectField, StatusPill, Tag } from "@/components/common/ui-kit";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectFormDialog } from "@/components/projects/ProjectFormDialog";
import { cn } from "@/lib/utils";
import { PROJECT_STATUS, timeAgo } from "@/lib/format";
import { api, errorMessage, useApiMutation, useProjects } from "@/lib/services";
import type { Project } from "@/types";

function RowActions({ p, onEdit, onDelete }: { p: Project; onEdit: () => void; onDelete: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger data-testid={`project-actions-${p.id}`} className="flex size-6 items-center justify-center rounded text-[#71717A] hover:bg-accent hover:text-foreground">
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem data-testid={`project-edit-${p.id}`} onClick={onEdit}><Pencil className="size-3.5" />Edit</DropdownMenuItem>
        <DropdownMenuItem data-testid={`project-delete-${p.id}`} variant="destructive" onClick={onDelete}><Trash2 className="size-3.5" />Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function Projects() {
  const q = useProjects();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const del = useApiMutation((id: string) => api.deleteProject(id), ["projects", "tasks", "executions", "memories", "approvals"]);

  const projects = useMemo(() => (q.data ?? []).filter((p) =>
    (status === "all" || p.status === status) &&
    (p.name + p.description + p.languages.join(" ") + p.frameworks.join(" ")).toLowerCase().includes(search.toLowerCase())), [q.data, search, status]);

  return (
    <div>
      <PageHeader title="Projects" description="Repositories registered with DevFlow. Each keeps its own tasks, memory and execution history."
        actions={<Button data-testid="create-project-button" onClick={() => setCreating(true)}><Plus className="size-4" />New project</Button>} />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#71717A]" />
          <Input data-testid="projects-search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects…" className="pl-8" />
        </div>
        <div className="w-40">
          <SelectField testId="projects-status-filter" value={status} onChange={setStatus}
            options={[{ value: "all", label: "All statuses" }, { value: "active", label: "Active" }, { value: "paused", label: "Paused" }, { value: "archived", label: "Archived" }]} />
        </div>
        <div className="flex rounded-md border border-border p-0.5 sm:ml-auto">
          {(["grid", "list"] as const).map((v) => (
            <button key={v} data-testid={`projects-view-${v}`} onClick={() => setView(v)} aria-label={`${v} view`}
              className={cn("flex size-7 items-center justify-center rounded transition-colors", view === v ? "bg-[#27272A] text-foreground" : "text-[#71717A] hover:text-foreground")}>
              {v === "grid" ? <LayoutGrid className="size-3.5" /> : <List className="size-3.5" />}
            </button>
          ))}
        </div>
      </div>

      <QueryRegion isLoading={q.isLoading} isError={q.isError} onRetry={() => q.refetch()} isEmpty={projects.length === 0}
        empty={<EmptyState title={q.data?.length ? "No projects match your filters" : "No projects yet"} hint="Register a repository so agents can work with persistent context."
          action={<Button data-testid="empty-create-project-button" size="sm" onClick={() => setCreating(true)}><Plus className="size-3.5" />New project</Button>} />}>
        {view === "grid" ? (
          <div data-testid="projects-grid" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p) => <ProjectCard key={p.id} project={p} actions={<RowActions p={p} onEdit={() => setEditing(p)} onDelete={() => setDeleting(p)} />} />)}
          </div>
        ) : (
          <div data-testid="projects-list" className="rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {["Project", "Stack", "Status", "Progress", "Active", "Last activity", ""].map((h) => <TableHead key={h} className="h-9 text-[11px] uppercase tracking-wide text-[#71717A] first:pl-4">{h}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((p) => (
                  <TableRow key={p.id} data-testid={`project-row-${p.id}`} className="border-border/70 hover:bg-[#1A1A20]">
                    <TableCell className="pl-4"><Link to={`/projects/${p.id}`} className="text-[13px] font-medium hover:text-[#C4B5FD]">{p.name}</Link></TableCell>
                    <TableCell><div className="flex gap-1">{[...p.languages, ...p.frameworks].slice(0, 3).map((s) => <Tag key={s}>{s}</Tag>)}</div></TableCell>
                    <TableCell><StatusPill tone={PROJECT_STATUS[p.status].tone} label={PROJECT_STATUS[p.status].label} /></TableCell>
                    <TableCell><div className="flex w-32 items-center gap-2"><ProgressBar value={p.progress} /><span className="font-mono text-[11px] text-[#A1A1AA]">{p.progress}%</span></div></TableCell>
                    <TableCell className="font-mono text-[12px]">{p.active_tasks}</TableCell>
                    <TableCell className="font-mono text-[12px] text-[#71717A]">{timeAgo(p.updated_at)}</TableCell>
                    <TableCell className="pr-4 text-right"><RowActions p={p} onEdit={() => setEditing(p)} onDelete={() => setDeleting(p)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </QueryRegion>

      <ProjectFormDialog open={creating} onOpenChange={setCreating} />
      {editing && <ProjectFormDialog key={editing.id} open={!!editing} onOpenChange={(o) => !o && setEditing(null)} project={editing} />}
      <ConfirmDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} destructive testId="delete-project-dialog"
        title={`Delete ${deleting?.name ?? "project"}?`} typeToConfirm={deleting?.name}
        description="This permanently removes the project and its tasks, executions, memory and approvals from DevFlow. Your Git repository is not touched."
        confirmLabel="Delete project" pending={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting.id, { onSuccess: () => { toast.success("Project deleted"); setDeleting(null); }, onError: (e) => toast.error(errorMessage(e)) })} />
    </div>
  );
}
