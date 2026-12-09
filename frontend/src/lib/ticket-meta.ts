import type { TaskT, TicketSla } from "@/types"
import { formatDuration } from "./format"

// Vocabulário dos chamados num lugar só: prioridade, etapa, prazo e classificação.
// As classes usam os tokens de status de src/index.css (bg-critical-soft, text-waiting-foreground...).

export const PRIORITIES = ["Crítica", "Alta", "Média", "Baixa"] as const
export type Priority = (typeof PRIORITIES)[number]

type PriorityMeta = {
  /** Prazo de atendimento, igual ao SLA_HOURS do backend */
  slaHours: number
  hint: string
  badge: string
  dot: string
  rank: number
}

export const PRIORITY_META: Record<Priority, PriorityMeta> = {
  Crítica: { slaHours: 4, hint: "Parou o trabalho de alguém", badge: "bg-critical-soft text-critical-foreground", dot: "bg-critical", rank: 4 },
  Alta: { slaHours: 8, hint: "Atrapalha muito, sem alternativa", badge: "bg-high-soft text-high-foreground", dot: "bg-high", rank: 3 },
  Média: { slaHours: 24, hint: "Atrapalha, mas dá para contornar", badge: "bg-medium-soft text-medium-foreground", dot: "bg-medium", rank: 2 },
  Baixa: { slaHours: 72, hint: "Pode esperar", badge: "bg-slate-100 text-slate-600", dot: "bg-slate-400", rank: 1 },
}

export const priorityMeta = (priority: string): PriorityMeta => PRIORITY_META[priority as Priority] ?? PRIORITY_META.Baixa

/** Etapas de um chamado aberto, na ordem do quadro */
export const OPEN_STATUSES = ["backlog", "pending", "todo"] as const
export type OpenStatus = (typeof OPEN_STATUSES)[number]

type StatusMeta = {
  label: string
  /** Rótulo gravado no histórico; o backend o reconhece ao calcular o prazo */
  historyLabel: string
  badge: string
  dot: string
}

export const STATUS_META: Record<OpenStatus | "finalizado", StatusMeta> = {
  backlog: { label: "Para fazer", historyLabel: "Para Fazer", badge: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
  pending: { label: "Em andamento", historyLabel: "Em Andamento", badge: "bg-primary/10 text-primary-dark", dot: "bg-primary" },
  todo: { label: "Aguardando cliente", historyLabel: "Aguardando Cliente", badge: "bg-waiting-soft text-waiting-foreground", dot: "bg-waiting" },
  finalizado: { label: "Finalizado", historyLabel: "Finalizado", badge: "bg-success-soft text-success-foreground", dot: "bg-success" },
}

export const statusMeta = (ticket: Pick<TaskT, "status" | "isArchived">): StatusMeta =>
  ticket.isArchived ? STATUS_META.finalizado : (STATUS_META[ticket.status as OpenStatus] ?? STATUS_META.backlog)

const HISTORY_ALIASES: Record<string, OpenStatus | "finalizado"> = {
  backlog: "backlog",
  "para fazer": "backlog",
  pending: "pending",
  "em andamento": "pending",
  todo: "todo",
  "aguardando cliente": "todo",
  finalizado: "finalizado",
}

/** Rótulo de tela para um valor gravado no histórico ("Para Fazer", "pending"...) */
export const historyStatusLabel = (value: string): string => {
  const status = HISTORY_ALIASES[value.trim().toLowerCase()]
  return status ? STATUS_META[status].label : value
}

export const CLASSIFICATIONS =["Erro", "Dúvida", "Solicitação", "Configuração", "Outros"] as const

export type SlaTone = "late" | "soon" | "ok" | "paused"

/** Texto do prazo: "Atrasado 2 h", "Vence em 40 min", "Pausado" */
export function slaLabel(sla: TicketSla): { text: string; tone: SlaTone } {
  if (sla.state === "paused") return { text: "Pausado", tone: "paused" }
  if (sla.state === "overdue") return { text: `Atrasado ${formatDuration(sla.remainingHours)}`, tone: "late" }
  return { text: `Vence em ${formatDuration(sla.remainingHours)}`, tone: sla.state === "due_soon" ? "soon" : "ok" }
}

/** Para ordenar pela urgência: atrasados primeiro, pausados e finalizados no fim */
export function slaUrgency(ticket: TaskT): number {
  const sla = ticket.sla
  if (!sla) return Number.MAX_SAFE_INTEGER
  if (sla.state === "paused") return Number.MAX_SAFE_INTEGER - 1
  return sla.remainingHours
}
