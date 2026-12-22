import { useMemo, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Activity,
  Bell,
  Bot,
  Brain,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Menu,
  PlayCircle,
  Plug,
  Search,
  Settings,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/format";
import {
  useApprovals,
  useExecutions,
  useLookups,
  useSettings,
} from "@/lib/services";

const WORKSPACE = [
  { to: "/", label: "Overview", icon: LayoutDashboard, id: "overview" },
  { to: "/projects", label: "Projects", icon: FolderKanban, id: "projects" },
  { to: "/tasks", label: "Tasks", icon: ListChecks, id: "tasks" },
  { to: "/agents", label: "Agents", icon: Bot, id: "agents" },
  { to: "/providers", label: "Providers", icon: Plug, id: "providers" },
  {
    to: "/executions",
    label: "Executions",
    icon: PlayCircle,
    id: "executions",
  },
  { to: "/memory", label: "Project Memory", icon: Brain, id: "memory" },
];
const MANAGEMENT = [
  { to: "/approvals", label: "Approvals", icon: ShieldCheck, id: "approvals" },
  { to: "/logs", label: "Activity Logs", icon: Activity, id: "logs" },
];
const TITLES: Record<string, string> = {
  "": "Overview",
  projects: "Projects",
  tasks: "Tasks",
  agents: "Agents",
  providers: "Providers",
  executions: "Executions",
  memory: "Project Memory",
  approvals: "Approvals",
  logs: "Activity Logs",
  settings: "Settings",
};

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "D"
  );
}

function NavItem({
  to,
  label,
  icon: Icon,
  id,
  badge,
  onNavigate,
}: {
  to: string;
  label: string;
  icon: typeof Bot;
  id: string;
  badge?: number;
  onNavigate?: () => void;
}) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      onClick={onNavigate}
      data-testid={`nav-${id}-link`}
      className={({ isActive }) =>
        cn(
          "group relative flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors duration-150",
          isActive
            ? "bg-sidebar-accent text-foreground"
            : "text-[#8E8E99] hover:bg-sidebar-accent/60 hover:text-foreground",
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute -left-3 h-4 w-[2px] rounded-r bg-[#8B5CF6]" />
          )}
          <Icon
            className={cn(
              "size-4",
              isActive
                ? "text-[#A78BFA]"
                : "text-[#6B6B76] group-hover:text-[#A1A1AA]",
            )}
          />
          <span className="flex-1">{label}</span>
          {!!badge && (
            <span className="rounded bg-[#1E1838] px-1.5 font-mono text-[10px] text-[#C4B5FD]">
              {badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pending = (useApprovals().data ?? []).filter(
    (a) => a.status === "pending",
  ).length;
  const settings = useSettings().data;
  const name = settings?.profile_name ?? "Developer";
  return (
    <div className="flex h-full flex-col">
      <Link
        to="/"
        onClick={onNavigate}
        data-testid="sidebar-brand"
        className="flex h-14 items-center gap-2.5 px-5"
      >
        <span className="flex size-7 items-center justify-center rounded-md bg-[#8B5CF6] shadow-[0_0_0_1px_#A78BFA_inset,0_4px_16px_-4px_#8B5CF680]">
          <Workflow className="size-4 text-white" />
        </span>
        <span className="text-[14px] font-semibold tracking-tight">
          DevFlow <span className="text-[#A78BFA]">AI</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pt-3">
        <div className="space-y-0.5 pl-3">
          <p className="mb-2 px-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#5A5A66]">
            Workspace
          </p>
          {WORKSPACE.map((n) => (
            <NavItem key={n.to} {...n} onNavigate={onNavigate} />
          ))}
        </div>
        <div className="space-y-0.5 pl-3">
          <p className="mb-2 px-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#5A5A66]">
            Management
          </p>
          {MANAGEMENT.map((n) => (
            <NavItem
              key={n.to}
              {...n}
              badge={n.id === "approvals" ? pending : undefined}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </nav>
      <div className="space-y-0.5 border-t border-sidebar-border p-3 pl-6">
        <NavItem
          to="/settings"
          label="Settings"
          icon={Settings}
          id="settings"
          onNavigate={onNavigate}
        />
        <Link
          to="/settings?section=general"
          onClick={onNavigate}
          data-testid="sidebar-user-profile"
          className="mt-1 flex items-center gap-2.5 rounded-md px-2.5 py-2 transition-colors hover:bg-sidebar-accent/60"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-[#27272A] text-[11px] font-medium">
            {initials(name)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-medium">
              {name}
            </span>
            <span className="block truncate text-[11px] text-[#71717A]">
              {settings?.workspace_name ?? "DevFlow Workspace"}
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
}

function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { projects, tasks, agents } = useLookups();
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return [
      ...projects
        .filter((p) => p.name.toLowerCase().includes(s))
        .map((p) => ({
          kind: "Project",
          label: p.name,
          to: `/projects/${p.id}`,
          id: p.id,
        })),
      ...tasks
        .filter((t) => t.title.toLowerCase().includes(s))
        .map((t) => ({
          kind: "Task",
          label: t.title,
          to: `/tasks?task=${t.id}`,
          id: t.id,
        })),
      ...agents
        .filter((a) => a.name.toLowerCase().includes(s))
        .map((a) => ({
          kind: "Agent",
          label: a.name,
          to: `/agents?agent=${a.id}`,
          id: a.id,
        })),
    ].slice(0, 8);
  }, [q, projects, tasks, agents]);
  return (
    <div className="relative w-full max-w-xs">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#71717A]" />
      <Input
        data-testid="global-search-input"
        value={q}
        placeholder="Search projects, tasks, agents…"
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="h-8 bg-[#111114] pl-8 text-[13px]"
      />
      {open && q.trim() && (
        <div
          data-testid="global-search-results"
          className="df-enter absolute left-0 right-0 top-9 z-50 overflow-hidden rounded-md border border-border bg-popover shadow-xl"
        >
          {results.length === 0 ? (
            <p className="px-3 py-3 text-[12px] text-muted-foreground">
              No matches
            </p>
          ) : (
            results.map((r) => (
              <button
                key={r.kind + r.id}
                data-testid={`global-search-result-${r.id}`}
                onMouseDown={() => {
                  navigate(r.to);
                  setQ("");
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] hover:bg-accent"
              >
                <span className="w-14 shrink-0 font-mono text-[10px] uppercase text-[#71717A]">
                  {r.kind}
                </span>
                <span className="truncate">{r.label}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const approvals = (useApprovals().data ?? []).filter(
    (a) => a.status === "pending",
  );
  const failed = (useExecutions().data ?? [])
    .filter((e) => e.status === "failed" || e.status === "interrupted")
    .slice(0, 3);
  const count = approvals.length + failed.length;
  return (
    <Popover>
      <PopoverTrigger
        data-testid="notifications-button"
        className="relative flex size-8 items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:bg-accent hover:text-foreground"
      >
        <Bell className="size-4" />
        {count > 0 && (
          <span
            data-testid="notifications-count"
            className="absolute right-1 top-1 size-2 rounded-full bg-[#8B5CF6] ring-2 ring-background"
          />
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80 p-0"
        data-testid="notifications-panel"
      >
        <div className="border-b border-border px-3 py-2.5 text-[12px] font-medium">
          Notifications
        </div>
        <div className="max-h-80 overflow-y-auto">
          {count === 0 && (
            <p className="px-3 py-4 text-[12px] text-muted-foreground">
              You're all caught up.
            </p>
          )}
          {approvals.map((a) => (
            <Link
              key={a.id}
              to="/approvals"
              className="block border-b border-border/60 px-3 py-2.5 hover:bg-accent"
            >
              <p className="text-[12px]">
                <span className="text-[#FCD34D]">Approval needed · </span>
                {a.title}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#71717A]">
                {timeAgo(a.created_at)}
              </p>
            </Link>
          ))}
          {failed.map((e) => (
            <Link
              key={e.id}
              to={`/executions/${e.id}`}
              className="block border-b border-border/60 px-3 py-2.5 hover:bg-accent"
            >
              <p className="text-[12px]">
                <span className="text-[#FCA5A5]">Execution {e.status} · </span>
                <span className="font-mono">{e.short_id}</span>
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#71717A]">
                {timeAgo(e.completed_at ?? e.started_at)}
              </p>
            </Link>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function useBreadcrumbs(): { label: string; to?: string }[] {
  const { pathname } = useLocation();
  const { projectMap } = useLookups();
  const parts = pathname.split("/").filter(Boolean);
  const root = parts[0] ?? "";
  const crumbs: { label: string; to?: string }[] = [
    {
      label: TITLES[root] ?? "Not found",
      to: parts.length > 1 ? `/${root}` : undefined,
    },
  ];
  if (parts[1]) {
    const label =
      root === "projects"
        ? (projectMap[parts[1]]?.name ?? "Project")
        : root === "executions"
          ? "Execution detail"
          : parts[1];
    crumbs.push({ label });
  }
  return crumbs;
}

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const crumbs = useBreadcrumbs();
  const initialsName = useSettings().data?.profile_name ?? "Developer";
  return (
    <div className="min-h-screen bg-background">
      <aside
        data-testid="sidebar"
        className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-sidebar-border bg-sidebar lg:block"
      >
        <SidebarBody />
      </aside>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-64 border-sidebar-border bg-sidebar p-0"
          showCloseButton={false}
        >
          <SidebarBody onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="lg:pl-60">
        <header
          data-testid="topbar"
          className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md md:px-8"
        >
          <button
            data-testid="mobile-menu-button"
            onClick={() => setMobileOpen(true)}
            className="flex size-8 items-center justify-center rounded-md text-[#A1A1AA] hover:bg-accent lg:hidden"
          >
            <Menu className="size-4" />
          </button>
          <nav
            data-testid="breadcrumbs"
            className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px]"
          >
            <span className="hidden text-[#71717A] sm:inline">Workspace</span>
            {crumbs.map((c, i) => (
              <span key={i} className="flex min-w-0 items-center gap-1.5">
                <span className="hidden text-[#3F3F46] sm:inline">/</span>
                {c.to ? (
                  <Link
                    to={c.to}
                    className="truncate text-[#A1A1AA] hover:text-foreground"
                  >
                    {c.label}
                  </Link>
                ) : (
                  <span
                    data-testid="topbar-page-title"
                    className="truncate font-medium text-foreground"
                  >
                    {c.label}
                  </span>
                )}
              </span>
            ))}
          </nav>
          <div className="hidden md:block md:w-72">
            <GlobalSearch />
          </div>
          <Notifications />
          <Link
            to="/settings?section=general"
            data-testid="topbar-avatar"
            className="flex size-8 items-center justify-center rounded-full border border-border bg-[#18181B] text-[11px] font-medium hover:border-[#3F3F46]"
          >
            {initials(initialsName)}
          </Link>
        </header>
        <main className="mx-auto max-w-[1600px] p-4 md:p-8">
          <Outlet />
        </main>
      </div>
      <Toaster position="bottom-right" theme="dark" />
    </div>
  );
}
