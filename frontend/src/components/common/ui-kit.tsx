import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RotateCw } from "lucide-react";
import { Hexagon, Plug } from "lucide-react";
import { SiAnthropic, SiGooglegemini } from "@icons-pack/react-simple-icons";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { TONES, type Tone } from "@/lib/format";
import type { ProviderType } from "@/types";

export function StatusPill({ tone, label, pulse, testId, className }: { tone: Tone; label: string; pulse?: boolean; testId?: string; className?: string }) {
  const t = TONES[tone];
  return (
    <span
      data-testid={testId}
      className={cn("inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded-[5px] border px-1.5 text-[11px] font-medium", className)}
      style={{ background: t.bg, color: t.text, borderColor: t.border }}
    >
      <span className={cn("size-1.5 rounded-full", pulse && "animate-pulse")} style={{ background: t.dot }} />
      {label}
    </span>
  );
}

export function Tag({ children, mono }: { children: ReactNode; mono?: boolean }) {
  return (
    <span className={cn("inline-flex h-5 items-center rounded-[5px] border border-border bg-[#18181B] px-1.5 text-[11px] text-[#A1A1AA]", mono && "font-mono")}>
      {children}
    </span>
  );
}

export function Panel({ title, action, children, className, testId, bodyClassName }: {
  title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; testId?: string; bodyClassName?: string;
}) {
  return (
    <section data-testid={testId} className={cn("rounded-lg border border-border bg-card", className)}>
      {(title || action) && (
        <header className="flex h-11 items-center justify-between gap-3 border-b border-border px-4">
          <h2 className="text-[13px] font-medium text-foreground">{title}</h2>
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 data-testid="page-title" className="text-[22px] font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, hint, action, testId = "empty-state" }: { title: string; hint?: string; action?: ReactNode; testId?: string }) {
  return (
    <div data-testid={testId} className="df-grid-bg flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-6 py-12 text-center">
      <Inbox className="size-5 text-[#71717A]" />
      <p className="text-[13px] font-medium">{title}</p>
      {hint && <p className="max-w-sm text-[12px] text-muted-foreground">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = "Could not reach the DevFlow backend.", onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div data-testid="error-state" className="flex flex-col items-center justify-center gap-2 rounded-lg border border-[#7F1D1D]/60 bg-[#2D1214]/40 px-6 py-10 text-center">
      <AlertTriangle className="size-5 text-[#F87171]" />
      <p className="text-[13px] text-[#FCA5A5]">{message}</p>
      {onRetry && (
        <Button data-testid="error-retry-button" size="sm" variant="outline" onClick={onRetry}>
          <RotateCw className="size-3.5" /> Retry
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("relative overflow-hidden rounded-md bg-[#18181B]", className)}><div className="df-scan absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" /></div>;
}

export function LoadingRows({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div data-testid="loading-state" className={cn("space-y-2", className)}>
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
    </div>
  );
}

/** Renders loading / error / empty / content for a query-backed region. Never gates the whole page. */
export function QueryRegion({ isLoading, isError, onRetry, isEmpty, empty, children, rows }: {
  isLoading: boolean; isError: boolean; onRetry?: () => void; isEmpty?: boolean; empty?: ReactNode; children: ReactNode; rows?: number;
}) {
  if (isLoading) return <LoadingRows rows={rows} />;
  if (isError) return <ErrorState onRetry={onRetry} />;
  if (isEmpty) return <>{empty}</>;
  return <>{children}</>;
}

export function Toggle({ checked, onChange, testId, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; testId: string; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} data-testid={testId} disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 disabled:opacity-50",
        checked ? "border-[#7C3AED] bg-[#8B5CF6]" : "border-border bg-[#27272A]")}
    >
      <span className={cn("block size-3.5 rounded-full bg-white shadow transition-transform duration-150", checked ? "translate-x-[18px]" : "translate-x-[2px]")} />
    </button>
  );
}

export function ProviderLogo({ type, size = 32 }: { type: ProviderType | undefined; size?: number }) {
  const inner = size * 0.5;
  const styles: Record<ProviderType, { bg: string; node: ReactNode }> = {
    anthropic: { bg: "#D97757", node: <SiAnthropic size={inner} color="#191919" /> },
    google: { bg: "#1A2540", node: <SiGooglegemini size={inner} color="#8AB4F8" /> },
    openai: { bg: "#F4F4F5", node: <Hexagon size={inner} color="#111" strokeWidth={2.4} /> },
    mock: {
      bg: "#27272A",
      node: <Plug size={inner} color="#A1A1AA" />,
    },
  };
  const s = type ? styles[type] : { bg: "#27272A", node: null };
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-md" style={{ width: size, height: size, background: s.bg }}>
      {s.node}
    </span>
  );
}

export interface Option { value: string; label: string }
export function SelectField({ value, onChange, options, placeholder = "Select…", testId, className }: {
  value: string; onChange: (v: string) => void; options: Option[]; placeholder?: string; testId: string; className?: string;
}) {
  const labels = Object.fromEntries(options.map((o) => [o.value, o.label]));
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger data-testid={testId} className={cn("w-full", className)}>
        <SelectValue>{(v) => (v ? labels[v as string] ?? (v as string) : <span className="text-muted-foreground">{placeholder}</span>)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} data-testid={`${testId}-option-${o.value}`}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function KeyVal({ k, v, mono }: { k: string; v: ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-[13px]">
      <span className="shrink-0 text-muted-foreground">{k}</span>
      <span className={cn("min-w-0 text-right text-foreground", mono && "font-mono text-[12px]")}>{v}</span>
    </div>
  );
}

export function ProgressBar({ value, testId }: { value: number; testId?: string }) {
  return (
    <div data-testid={testId} className="h-1.5 w-full overflow-hidden rounded-full bg-[#27272A]">
      <div className="h-full rounded-full bg-[#8B5CF6] transition-[width] duration-500" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
