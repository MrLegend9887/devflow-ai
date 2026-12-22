import { Link } from "react-router-dom";
import { ArrowUpRight, Bot, FolderKanban, Info, PlayCircle, ShieldCheck } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format, subDays } from "date-fns";
import { Panel, ProviderLogo, QueryRegion, StatusPill, EmptyState } from "@/components/common/ui-kit";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ExecutionsTable } from "@/components/executions/ExecutionsTable";
import { ActivityFeed } from "@/components/activity/ActivityFeed";
import { AGENT_STATUS, duration, timeAgo } from "@/lib/format";
import { useActivity, useAgents, useApprovals, useExecutions, useLookups, useProjects, useSettings, useTasks } from "@/lib/services";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Kpi({ label, value, sub, icon: Icon, to, testId, accent }: { label: string; value: number | string; sub: string; icon: typeof Bot; to: string; testId: string; accent?: boolean }) {
  return (
    <Link to={to} data-testid={testId} className="group relative overflow-hidden rounded-lg border border-border bg-card p-4 transition-[border-color,transform] duration-150 hover:-translate-y-[1px] hover:border-[#3F3F46]">
      <div className="flex items-center justify-between">
        <span className="text-[12px] text-[#A1A1AA]">{label}</span>
        <Icon className={accent ? "size-4 text-[#A78BFA]" : "size-4 text-[#52525B]"} />
      </div>
      <p data-testid={`${testId}-value`} className="mt-3 font-mono text-[28px] font-medium leading-none tracking-tight">{value}</p>
      <p className="mt-2 flex items-center gap-1 text-[12px] text-[#71717A]">{sub}<ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" /></p>
    </Link>
  );
}

export default function Overview() {
  const projectsQ = useProjects();
  const tasksQ = useTasks();
  const agentsQ = useAgents();
  const approvalsQ = useApprovals();
  const execQ = useExecutions();
  const activityQ = useActivity();
  const name = useSettings().data?.profile_name ?? "Developer";
  const { taskMap, providerMap, projectMap } = useLookups();

  const projects = projectsQ.data ?? [];
  const tasks = tasksQ.data ?? [];
  const agents = agentsQ.data ?? [];
  const executions = execQ.data ?? [];
  const pending = (approvalsQ.data ?? []).filter((a) => a.status === "pending");
  const active = projects.filter((p) => p.status === "active");
  const loaded = !projectsQ.isLoading && !tasksQ.isLoading;

  const chart = Array.from({ length: 7 }).map((_, i) => {
    const day = subDays(new Date(), 6 - i);
    const key = format(day, "yyyy-MM-dd");
    const sameDay = executions.filter((e) => format(new Date(e.started_at), "yyyy-MM-dd") === key);
    return {
      day: format(day, "EEE"),
      completed: sameDay.filter((e) => e.status === "completed").length,
      failed: sameDay.filter((e) => e.status === "failed" || e.status === "interrupted").length,
      running: sameDay.filter((e) => e.status === "running" || e.status === "queued").length,
    };
  });
  const finished = executions.filter((e) => e.status === "completed" || e.status === "failed");
  const successRate = finished.length ? Math.round((finished.filter((e) => e.status === "completed").length * 100) / finished.length) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 data-testid="overview-greeting" className="text-[22px] font-semibold tracking-tight">{greeting()}, {name}.</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">Here's what's happening across your development workspace.</p>
        </div>
        <p data-testid="sample-data-notice" className="flex items-center gap-1.5 rounded-md border border-border bg-[#111114] px-2.5 py-1.5 text-[11px] text-[#A1A1AA]">
          <Info className="size-3.5 text-[#A78BFA]" /> Sample workspace data · provider execution not connected yet
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi testId="kpi-active-projects" label="Active Projects" value={loaded ? active.length : "–"} sub={`${projects.length} registered`} icon={FolderKanban} to="/projects" />
        <Kpi testId="kpi-running-tasks" label="Running Tasks" value={loaded ? tasks.filter((t) => t.status === "running").length : "–"} sub={`${tasks.filter((t) => t.status === "queued").length} queued`} icon={PlayCircle} to="/tasks" accent />
        <Kpi testId="kpi-available-agents" label="Available Agents" value={agentsQ.isLoading ? "–" : agents.filter((a) => a.status === "available").length} sub={`${agents.filter((a) => a.status === "busy").length} busy · ${agents.length} total`} icon={Bot} to="/agents" />
        <Kpi testId="kpi-pending-approvals" label="Pending Approvals" value={approvalsQ.isLoading ? "–" : pending.length} sub={`${pending.filter((a) => a.risk === "critical" || a.risk === "high").length} high risk`} icon={ShieldCheck} to="/approvals" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel testId="executions-chart-panel" className="xl:col-span-2" title="Execution throughput · last 7 days"
          action={<span className="font-mono text-[11px] text-[#71717A]">success rate <span className="text-[#86EFAC]">{successRate}%</span></span>} bodyClassName="h-[240px] p-4 pl-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke="#1F1F23" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#71717A", fontSize: 11 }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#71717A", fontSize: 11 }} width={36} />
              <Tooltip cursor={{ fill: "#ffffff06" }} contentStyle={{ background: "#141418", border: "1px solid #27272A", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "#FAFAFA" }} />
              <Bar dataKey="completed" stackId="a" fill="#8B5CF6" name="Completed" />
              <Bar dataKey="running" stackId="a" fill="#4C1D95" name="Running / queued" />
              <Bar dataKey="failed" stackId="a" fill="#EF4444" radius={[3, 3, 0, 0]} name="Failed / interrupted" />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel testId="agent-activity-panel" title="Agent activity" action={<Link to="/agents" className="text-[12px] text-[#A1A1AA] hover:text-foreground">All agents</Link>}>
          <QueryRegion isLoading={agentsQ.isLoading} isError={agentsQ.isError} onRetry={() => agentsQ.refetch()} isEmpty={agents.length === 0} empty={<div className="p-4"><EmptyState title="No agents registered" /></div>}>
            <ul className="divide-y divide-border">
              {agents.map((a) => {
                const st = AGENT_STATUS[a.status];
                const task = a.current_task_id ? taskMap[a.current_task_id] : undefined;
                const runningEx = executions.find((e) => e.agent_id === a.id && e.status === "running");
                return (
                  <li key={a.id} data-testid={`agent-activity-${a.id}`} className="flex items-center gap-3 px-4 py-3">
                    <ProviderLogo type={providerMap[a.provider_id]?.provider_type} size={28} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[13px] font-medium">{a.name}<span className="font-mono text-[11px] font-normal text-[#71717A]">{a.model}</span></p>
                      <p className="truncate text-[12px] text-[#A1A1AA]">{task ? task.title : `Idle · ${providerMap[a.provider_id]?.name ?? ""}`}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusPill tone={st.tone} label={st.label} pulse={a.status === "busy"} />
                      <span className="font-mono text-[11px] text-[#71717A]">{runningEx ? duration(runningEx.started_at) : timeAgo(a.last_activity)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </QueryRegion>
        </Panel>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13px] font-medium">Active projects</h2>
          <Link to="/projects" data-testid="overview-view-all-projects" className="text-[12px] text-[#A1A1AA] hover:text-foreground">View all</Link>
        </div>
        <QueryRegion isLoading={projectsQ.isLoading} isError={projectsQ.isError} onRetry={() => projectsQ.refetch()} isEmpty={active.length === 0}
          empty={<EmptyState title="No active projects" hint="Register a project to start orchestrating agents." action={<Link to="/projects" className="text-[12px] text-[#A78BFA]">Go to projects</Link>} />}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {active.slice(0, 3).map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        </QueryRegion>
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel testId="recent-executions-panel" className="xl:col-span-2" title="Recent executions" action={<Link to="/executions" className="text-[12px] text-[#A1A1AA] hover:text-foreground">View all</Link>}>
          <QueryRegion isLoading={execQ.isLoading} isError={execQ.isError} onRetry={() => execQ.refetch()} isEmpty={executions.length === 0}
            empty={<div className="p-4"><EmptyState title="No executions yet" /></div>}>
            <ExecutionsTable executions={executions.slice(0, 7)} compact testId="recent-executions-table" />
          </QueryRegion>
        </Panel>
        <Panel testId="recent-activity-panel" title="Recent activity" action={<Link to="/logs" className="text-[12px] text-[#A1A1AA] hover:text-foreground">Audit trail</Link>} bodyClassName="p-4">
          <QueryRegion isLoading={activityQ.isLoading} isError={activityQ.isError} onRetry={() => activityQ.refetch()} isEmpty={(activityQ.data ?? []).length === 0} empty={<EmptyState title="No activity yet" />}>
            <ActivityFeed items={(activityQ.data ?? []).slice(0, 8)} projectNames={Object.fromEntries(Object.values(projectMap).map((p) => [p.id, p.name]))} />
          </QueryRegion>
        </Panel>
      </div>
    </div>
  );
}
