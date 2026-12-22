import { Bot, CheckCircle2, FolderKanban, GitCommit, Plug, ShieldCheck, Brain, ListChecks, PlayCircle, Settings, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/format";
import type { Activity, ActivityType } from "@/types";

const ICONS: Record<ActivityType, typeof Bot> = {
  project: FolderKanban, task: ListChecks, assignment: UserCheck, execution: PlayCircle, provider: Plug,
  memory: Brain, approval: ShieldCheck, git: GitCommit, agent: Bot, settings: Settings,
};
const SEV: Record<Activity["severity"], string> = {
  info: "text-[#A1A1AA] border-border", success: "text-[#4ADE80] border-[#14532D]", warning: "text-[#FBBF24] border-[#713F12]", error: "text-[#F87171] border-[#7F1D1D]",
};

export function ActivityFeed({ items, projectNames }: { items: Activity[]; projectNames?: Record<string, string> }) {
  return (
    <ol data-testid="activity-feed" className="relative">
      {items.map((a, i) => {
        const Icon = ICONS[a.type] ?? CheckCircle2;
        return (
          <li key={a.id} data-testid={`activity-item-${a.id}`} className="relative flex gap-3 pb-4 last:pb-0">
            {i < items.length - 1 && <span className="absolute left-[13px] top-7 bottom-0 w-px bg-border" />}
            <span className={cn("relative z-10 flex size-7 shrink-0 items-center justify-center rounded-md border bg-[#111114]", SEV[a.severity])}>
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-[13px] leading-snug text-[#E4E4E7]">{a.message}</p>
              <p className="mt-0.5 flex flex-wrap gap-x-2 font-mono text-[11px] text-[#71717A]">
                <span>{a.actor}</span>
                {a.project_id && projectNames?.[a.project_id] && <span>· {projectNames[a.project_id]}</span>}
                <span>· {timeAgo(a.created_at)}</span>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
