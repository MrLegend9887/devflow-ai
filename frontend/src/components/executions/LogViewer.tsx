import { useMemo, useState } from "react";
import { Copy, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { fmtTime } from "@/lib/format";
import type { LogLine } from "@/types";

const LEVEL: Record<LogLine["level"], { label: string; cls: string }> = {
  debug: { label: "DEBUG", cls: "text-[#71717A]" },
  info: { label: "INFO ", cls: "text-[#38BDF8]" },
  warn: { label: "WARN ", cls: "text-[#F59E0B]" },
  error: { label: "ERROR", cls: "text-[#EF4444]" },
  success: { label: "OK   ", cls: "text-[#22C55E]" },
};

/** Lightweight token highlighting: paths, quoted strings, numbers/HTTP codes, branch names. */
function highlight(msg: string) {
  const parts = msg.split(/(\"[^\"]*\"|'[^']*'|\b[\w./-]+\.(?:py|ts|tsx|go|sql|json|md|mdx)\b|devflow\/[\w-]+|\b\d{3}\b|\b\d+(?:\.\d+)?(?:ms|s|x)?\b)/g);
  return parts.map((p, i) => {
    if (!p) return null;
    if (/^["']/.test(p)) return <span key={i} className="text-[#FCD34D]">{p}</span>;
    if (/\.(py|ts|tsx|go|sql|json|md|mdx)$/.test(p) || p.startsWith("devflow/")) return <span key={i} className="text-[#C4B5FD]">{p}</span>;
    if (/^\d/.test(p)) return <span key={i} className="text-[#F0ABFC]">{p}</span>;
    return <span key={i}>{p}</span>;
  });
}

export function LogViewer({ logs, live }: { logs: LogLine[]; live?: boolean }) {
  const [filter, setFilter] = useState<LogLine["level"] | "all">("all");
  const [q, setQ] = useState("");
  const shown = useMemo(() => logs.filter((l) => (filter === "all" || l.level === filter) && l.message.toLowerCase().includes(q.toLowerCase())), [logs, filter, q]);
  const copy = () => {
    navigator.clipboard?.writeText(logs.map((l) => `${l.ts} ${l.level.toUpperCase()} ${l.message}`).join("\n"));
    toast.success("Logs copied");
  };
  return (
    <div data-testid="log-viewer" className="overflow-hidden rounded-lg border border-border bg-[#0A0A0D]">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-[#0D0D10] px-3 py-2">
        <div className="flex gap-1.5 pr-2">
          <span className="size-2.5 rounded-full bg-[#3F3F46]" /><span className="size-2.5 rounded-full bg-[#3F3F46]" /><span className="size-2.5 rounded-full bg-[#3F3F46]" />
        </div>
        <span className="font-mono text-[11px] text-[#71717A]">stdout · {logs.length} lines</span>
        {live && <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#C4B5FD]"><span className="size-1.5 animate-pulse rounded-full bg-[#8B5CF6]" />live</span>}
        <div className="ml-auto flex items-center gap-1">
          {(["all", "info", "warn", "error", "success"] as const).map((lv) => (
            <button key={lv} data-testid={`log-filter-${lv}`} onClick={() => setFilter(lv)}
              className={cn("rounded px-2 py-0.5 font-mono text-[11px] transition-colors", filter === lv ? "bg-[#27272A] text-foreground" : "text-[#71717A] hover:text-[#A1A1AA]")}>
              {lv}
            </button>
          ))}
          <div className="relative ml-1">
            <Search className="pointer-events-none absolute left-1.5 top-1/2 size-3 -translate-y-1/2 text-[#52525B]" />
            <input data-testid="log-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="grep"
              className="h-6 w-28 rounded border border-border bg-transparent pl-5 pr-1 font-mono text-[11px] outline-none focus:border-[#8B5CF6]" />
          </div>
          <button data-testid="log-copy-button" onClick={copy} className="ml-1 rounded p-1 text-[#71717A] hover:text-foreground" aria-label="Copy logs"><Copy className="size-3.5" /></button>
        </div>
      </div>
      <div className="max-h-[460px] overflow-y-auto p-3 font-mono text-[12px] leading-[1.7]">
        {shown.length === 0 && <p className="text-[#52525B]">No log lines match.</p>}
        {shown.map((l, i) => (
          <div key={i} data-testid="log-line" className="flex gap-3 rounded px-1 hover:bg-white/[0.02]">
            <span className="w-6 shrink-0 select-none text-right text-[#3F3F46]">{i + 1}</span>
            <span className="shrink-0 text-[#52525B]">{fmtTime(l.ts)}</span>
            <span className={cn("shrink-0 whitespace-pre font-medium", LEVEL[l.level].cls)}>{LEVEL[l.level].label}</span>
            <span className="min-w-0 break-words text-[#E4E4E7]">{highlight(l.message)}</span>
          </div>
        ))}
        {live && <div className="mt-1 pl-9 text-[#8B5CF6]"><span className="animate-pulse">▍</span></div>}
      </div>
    </div>
  );
}
