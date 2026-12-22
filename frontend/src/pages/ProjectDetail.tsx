import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, FolderGit2, GitBranch, GitCommit, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, ErrorState, KeyVal, Panel, ProgressBar, ProviderLogo, QueryRegion, Skeleton, StatusPill, Tag } from "@/components/common/ui-kit";
import { ProjectFormDialog } from "@/components/projects/ProjectFormDialog";
import { TaskCard, TaskDetailSheet } from "@/components/tasks/TaskDetail";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { ExecutionsTable } from "@/components/executions/ExecutionsTable";
import { MemoryCard, MemoryFormDialog } from "@/components/memory/MemoryParts";
import { ActivityFeed } from "@/components/activity/ActivityFeed";
import { AGENT_STATUS, fmtDate, KANBAN_COLUMNS, PROJECT_STATUS, TASK_STATUS, timeAgo } from "@/lib/format";
import { api, useCommits, useExecutions, useLookups, useMemories, useProject } from "@/lib/services";

export default function ProjectDetail() {
  const { id = "" } = useParams();
  const pq = useProject(id);
  const { tasks: allTasks, agentMap, providerMap } = useLookups();
  const executions = (useExecutions().data ?? []).filter((e) => e.project_id === id);
  const memories = (useMemories().data ?? []).filter((m) => m.project_id === id);
  const commitsQ = useCommits(id);
  const activityQ = useQuery({ queryKey: ["activity", "project", id], queryFn: () => api.activity({ project_id: id }) });
  const [editing, setEditing] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  const [creatingMem, setCreatingMem] = useState(false);
  const [openTask, setOpenTask] = useState<string | null>(null);

  if (pq.isError) return <ErrorState message="Project not found or backend unreachable." onRetry={() => pq.refetch()} />;
  const p = pq.data;
  const tasks = allTasks.filter((t) => t.project_id === id);
  const agentIds = [...new Set([...tasks.map((t) => t.assigned_agent_id), ...executions.map((e) => e.agent_id)].filter(Boolean) as string[])];
  const docs = memories.filter((m) => m.memory_type === "documentation" || m.memory_type === "instruction");

  return (
    <div>
      {!p ? <Skeleton className="mb-6 h-20 w-full" /> : (
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 data-testid="project-detail-name" className="text-[22px] font-semibold tracking-tight">{p.name}</h1>
              <StatusPill tone={PROJECT_STATUS[p.status].tone} label={PROJECT_STATUS[p.status].label} />
            </div>
            <p className="mt-1 max-w-2xl text-[13px] text-[#A1A1AA]">{p.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#71717A]">
              {p.repository_url && <a href={p.repository_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-[#C4B5FD]"><GitBranch className="size-3" />{p.repository_url.replace("https://", "")}</a>}
              {p.local_path && <span className="flex items-center gap-1"><FolderGit2 className="size-3" />{p.local_path}</span>}
            </div>
          </div>
          <div className="flex gap-2">
            <Button data-testid="project-edit-button" variant="outline" onClick={() => setEditing(true)}><Pencil className="size-3.5" />Edit</Button>
            <Button data-testid="project-new-task-button" onClick={() => setCreatingTask(true)}><Plus className="size-4" />New task</Button>
          </div>
        </div>
      )}

      <Tabs defaultValue="overview">
        <TabsList variant="line" className="mb-5 w-full justify-start overflow-x-auto border-b border-border">
          {["overview", "tasks", "agents", "executions", "memory", "documentation", "git"].map((t) => (
            <TabsTrigger key={t} value={t} data-testid={`project-tab-${t}`} className="capitalize">{t === "git" ? "Git Activity" : t}</TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Panel title="Progress" bodyClassName="p-4">
                <div className="mb-3 flex items-end justify-between">
                  <span data-testid="project-detail-progress" className="font-mono text-[28px] leading-none">{p?.progress ?? 0}%</span>
                  <span className="text-[12px] text-[#71717A]">{p?.completed_tasks ?? 0} of {p?.total_tasks ?? 0} tasks completed</span>
                </div>
                <ProgressBar value={p?.progress ?? 0} />
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {KANBAN_COLUMNS.map((s) => (
                    <div key={s} className="rounded-md border border-border bg-[#111114] p-2">
                      <p className="text-[11px] text-[#71717A]">{TASK_STATUS[s].label}</p>
                      <p className="font-mono text-[16px]">{tasks.filter((t) => t.status === s).length}</p>
                    </div>
                  ))}
                </div>
              </Panel>
              <Panel title="Recent activity" bodyClassName="p-4">
                <QueryRegion isLoading={activityQ.isLoading} isError={activityQ.isError} isEmpty={(activityQ.data ?? []).length === 0} empty={<EmptyState title="No activity yet" />}>
                  <ActivityFeed items={(activityQ.data ?? []).slice(0, 8)} />
                </QueryRegion>
              </Panel>
            </div>
            <Panel title="Project details" bodyClassName="divide-y divide-border px-4">
              <KeyVal k="Languages" v={<span className="flex flex-wrap justify-end gap-1">{p?.languages.map((l) => <Tag key={l}>{l}</Tag>)}</span>} />
              <KeyVal k="Frameworks" v={<span className="flex flex-wrap justify-end gap-1">{p?.frameworks.map((l) => <Tag key={l}>{l}</Tag>)}</span>} />
              <KeyVal k="Active tasks" v={p?.active_tasks ?? 0} mono />
              <KeyVal k="Executions" v={executions.length} mono />
              <KeyVal k="Memory records" v={memories.length} mono />
              <KeyVal k="Registered" v={fmtDate(p?.created_at)} mono />
              <KeyVal k="Last activity" v={timeAgo(p?.updated_at)} mono />
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="tasks">
          {tasks.length === 0 ? <EmptyState title="No tasks for this project" action={<Button size="sm" onClick={() => setCreatingTask(true)}>Create task</Button>} /> : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {KANBAN_COLUMNS.filter((s) => tasks.some((t) => t.status === s)).map((s) => (
                <div key={s} className="space-y-2">
                  <p className="text-[12px] text-[#A1A1AA]">{TASK_STATUS[s].label} · <span className="font-mono">{tasks.filter((t) => t.status === s).length}</span></p>
                  {tasks.filter((t) => t.status === s).map((t) => <TaskCard key={t.id} task={t} onOpen={() => setOpenTask(t.id)} />)}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="agents">
          {agentIds.length === 0 ? <EmptyState title="No agents have worked on this project" /> : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {agentIds.map((aid) => agentMap[aid]).filter(Boolean).map((a) => (
                <div key={a.id} data-testid={`project-agent-${a.id}`} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
                  <ProviderLogo type={providerMap[a.provider_id]?.provider_type} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium">{a.name}</p>
                    <p className="font-mono text-[11px] text-[#71717A]">{a.model} · {tasks.filter((t) => t.assigned_agent_id === a.id).length} tasks</p>
                  </div>
                  <StatusPill tone={AGENT_STATUS[a.status].tone} label={AGENT_STATUS[a.status].label} />
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="executions">
          {executions.length === 0 ? <EmptyState title="No executions yet" /> : (
            <div className="rounded-lg border border-border bg-card"><ExecutionsTable executions={executions} testId="project-executions-table" /></div>
          )}
        </TabsContent>

        <TabsContent value="memory">
          <div className="mb-4 flex justify-end"><Button data-testid="project-add-memory-button" size="sm" onClick={() => setCreatingMem(true)}><Plus className="size-3.5" />Add memory</Button></div>
          {memories.length === 0 ? <EmptyState title="No memory records" hint="Instructions, docs and decisions you add here are loaded into every agent session." /> : (
            <div className="space-y-3">{memories.map((m) => <MemoryCard key={m.id} memory={m} projectName={p?.name} />)}</div>
          )}
        </TabsContent>

        <TabsContent value="documentation">
          {docs.length === 0 ? <EmptyState title="No documentation indexed" hint="Add documentation or instruction memory to make it available to agents." /> : (
            <div className="grid gap-3 md:grid-cols-2">
              {docs.map((d) => (
                <article key={d.id} data-testid={`project-doc-${d.id}`} className="rounded-lg border border-border bg-card p-4">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] text-[#71717A]"><BookOpen className="size-3" />{d.memory_type} · updated {timeAgo(d.updated_at)}</p>
                  <h3 className="mt-1 text-[14px] font-medium">{d.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#A1A1AA]">{d.content}</p>
                </article>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="git">
          <QueryRegion isLoading={commitsQ.isLoading} isError={commitsQ.isError} isEmpty={(commitsQ.data ?? []).length === 0} empty={<EmptyState title="No Git activity recorded" />}>
            <div data-testid="project-git-activity" className="rounded-lg border border-border bg-card">
              {(commitsQ.data ?? []).map((c) => (
                <div key={c.id} className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 last:border-0">
                  <GitCommit className="size-4 text-[#71717A]" />
                  <span className="font-mono text-[12px] text-[#C4B5FD]">{c.sha}</span>
                  <span className="min-w-0 flex-1 truncate text-[13px]">{c.message}</span>
                  <Tag mono>{c.branch}</Tag>
                  <span className="font-mono text-[11px]"><span className="text-[#4ADE80]">+{c.additions}</span> <span className="text-[#F87171]">−{c.deletions}</span></span>
                  <span className="w-48 truncate text-right text-[12px] text-[#71717A]">{c.author}</span>
                  <span className="w-24 text-right font-mono text-[11px] text-[#71717A]">{timeAgo(c.created_at)}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[#71717A]">Commits recorded by DevFlow from agent executions. Live GitHub sync is not connected yet.</p>
          </QueryRegion>
        </TabsContent>
      </Tabs>

      {p && editing && <ProjectFormDialog open={editing} onOpenChange={setEditing} project={p} />}
      {creatingTask && <TaskFormDialog open={creatingTask} onOpenChange={setCreatingTask} defaultProjectId={id} />}
      {creatingMem && <MemoryFormDialog open={creatingMem} onOpenChange={setCreatingMem} defaults={{ project_id: id }} />}
      <TaskDetailSheet task={allTasks.find((t) => t.id === openTask)} onClose={() => setOpenTask(null)} />
      {!p && !pq.isLoading && <Link to="/projects">Back</Link>}
    </div>
  );
}
