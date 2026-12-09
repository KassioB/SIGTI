import { PiClockBold, PiPauseBold, PiWarningBold } from "react-icons/pi"
import { cn } from "@/lib/utils"
import { priorityMeta, slaLabel, statusMeta } from "@/lib/ticket-meta"
import type { TaskT, TicketSla } from "@/types"

const pill = "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold"

export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  const meta = priorityMeta(priority)
  return (
    <span className={cn(pill, meta.badge, className)}>
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {priority}
    </span>
  )
}

export function StatusBadge({ ticket, className }: { ticket: Pick<TaskT, "status" | "isArchived">; className?: string }) {
  const meta = statusMeta(ticket)
  return (
    <span className={cn(pill, meta.badge, className)}>
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

const SLA_TONE = {
  late: "text-critical-foreground",
  soon: "text-waiting-foreground",
  ok: "text-slate-500",
  paused: "text-slate-400",
}

/** Prazo do chamado em texto, com ícone; nunca só a cor */
export function SlaText({ sla, className }: { sla?: TicketSla | null; className?: string }) {
  if (!sla) return <span className={cn("text-sm text-slate-400", className)}>—</span>
  const { text, tone } = slaLabel(sla)
  const Icon = tone === "late" ? PiWarningBold : tone === "paused" ? PiPauseBold : PiClockBold
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium tabular-nums", SLA_TONE[tone], className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {text}
    </span>
  )
}
