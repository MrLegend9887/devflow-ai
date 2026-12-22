import { useNavigate } from "react-router-dom";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProviderLogo, StatusPill } from "@/components/common/ui-kit";
import { duration, EXEC_STATUS, fmtDateTime, timeAgo } from "@/lib/format";
import { useLookups } from "@/lib/services";
import type { Execution } from "@/types";

export function ExecutionsTable({ executions, compact, testId = "executions-table" }: { executions: Execution[]; compact?: boolean; testId?: string }) {
  const navigate = useNavigate();
  const { projectMap, taskMap, agentMap, providerMap } = useLookups();
  return (
    <Table data-testid={testId}>
      <TableHeader>
        <TableRow className="border-border hover:bg-transparent">
          <TableHead className="h-9 pl-4 text-[11px] uppercase tracking-wide text-[#71717A]">Execution</TableHead>
          <TableHead className="h-9 text-[11px] uppercase tracking-wide text-[#71717A]">Task</TableHead>
          <TableHead className="h-9 text-[11px] uppercase tracking-wide text-[#71717A]">Project</TableHead>
          {!compact && <TableHead className="h-9 text-[11px] uppercase tracking-wide text-[#71717A]">Agent</TableHead>}
          <TableHead className="h-9 text-[11px] uppercase tracking-wide text-[#71717A]">Provider</TableHead>
          <TableHead className="h-9 text-[11px] uppercase tracking-wide text-[#71717A]">Status</TableHead>
          <TableHead className="h-9 text-[11px] uppercase tracking-wide text-[#71717A]">Duration</TableHead>
          <TableHead className="h-9 pr-4 text-right text-[11px] uppercase tracking-wide text-[#71717A]">{compact ? "When" : "Started"}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {executions.map((e) => {
          const provider = e.provider_id ? providerMap[e.provider_id] : undefined;
          const st = EXEC_STATUS[e.status];
          return (
            <TableRow key={e.id} data-testid={`execution-row-${e.id}`} onClick={() => navigate(`/executions/${e.id}`)}
              className="cursor-pointer border-border/70 transition-colors hover:bg-[#1A1A20]">
              <TableCell className="pl-4 font-mono text-[12px] text-[#C4B5FD]">{e.short_id}<span className="ml-1.5 text-[#52525B]">#{e.attempt_number}</span></TableCell>
              <TableCell className="max-w-[260px] truncate text-[13px]">{taskMap[e.task_id]?.title ?? "—"}</TableCell>
              <TableCell className="text-[13px] text-[#A1A1AA]">{projectMap[e.project_id]?.name ?? "—"}</TableCell>
              {!compact && <TableCell className="text-[13px]">{e.agent_id ? agentMap[e.agent_id]?.name ?? "—" : "—"}</TableCell>}
              <TableCell>
                <span className="flex items-center gap-2 text-[13px] text-[#A1A1AA]"><ProviderLogo type={provider?.provider_type} size={18} />{provider?.name ?? "—"}</span>
              </TableCell>
              <TableCell><StatusPill tone={st.tone} label={st.label} pulse={e.status === "running"} /></TableCell>
              <TableCell className="font-mono text-[12px] text-[#A1A1AA]">{e.status === "queued" ? "—" : duration(e.started_at, e.completed_at)}</TableCell>
              <TableCell className="pr-4 text-right font-mono text-[12px] text-[#71717A]">{compact ? timeAgo(e.started_at) : fmtDateTime(e.started_at)}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
