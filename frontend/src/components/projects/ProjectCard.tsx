import { Link } from "react-router-dom";
import { GitBranch } from "lucide-react";
import { ProgressBar, StatusPill, Tag } from "@/components/common/ui-kit";
import { PROJECT_STATUS, timeAgo } from "@/lib/format";
import type { Project } from "@/types";

export function ProjectCard({ project: p, actions }: { project: Project; actions?: React.ReactNode }) {
  const st = PROJECT_STATUS[p.status];
  return (
    <div data-testid={`project-card-${p.id}`} className="df-enter group relative flex flex-col rounded-lg border border-border bg-card p-4 transition-[border-color,transform] duration-150 hover:-translate-y-[1px] hover:border-[#3F3F46]">
      <div className="flex items-start justify-between gap-3">
        <Link to={`/projects/${p.id}`} data-testid={`project-card-link-${p.id}`} className="min-w-0 after:absolute after:inset-0">
          <h3 className="truncate text-[14px] font-medium">{p.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 truncate font-mono text-[11px] text-[#71717A]"><GitBranch className="size-3" />{p.repository_url.replace("https://github.com/", "") || p.local_path || "no repository"}</p>
        </Link>
        <div className="relative z-10 flex items-center gap-1">
          <StatusPill tone={st.tone} label={st.label} />
          {actions}
        </div>
      </div>
      <p className="mt-3 line-clamp-2 min-h-[36px] text-[13px] leading-relaxed text-[#A1A1AA]">{p.description || "No description"}</p>
      <div className="mt-3 flex flex-wrap gap-1">
        {[...p.languages, ...p.frameworks].slice(0, 5).map((s) => <Tag key={s}>{s}</Tag>)}
      </div>
      <div className="mt-4 space-y-1.5">
        <div className="flex justify-between text-[12px]">
          <span className="text-[#71717A]">Progress</span>
          <span className="font-mono text-[#D4D4D8]">{p.progress}%</span>
        </div>
        <ProgressBar value={p.progress} testId={`project-progress-${p.id}`} />
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[12px] text-[#71717A]">
        <span><span className="font-mono text-[#D4D4D8]">{p.active_tasks}</span> active · <span className="font-mono text-[#D4D4D8]">{p.total_tasks}</span> total</span>
        <span className="font-mono">{timeAgo(p.updated_at)}</span>
      </div>
    </div>
  );
}
