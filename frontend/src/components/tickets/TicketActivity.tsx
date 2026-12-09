import type { ReactNode } from "react"
import { PiArchiveBold, PiArrowCounterClockwiseBold, PiArrowRightBold, PiFlagBold } from "react-icons/pi"
import { formatDateTime, formatRelative } from "@/lib/format"
import { historyStatusLabel } from "@/lib/ticket-meta"
import { getInitials } from "@/utils/initials"
import type { HistoryItem, TaskT } from "@/types"

type Entry =
  | { kind: "created"; date: string }
  | { kind: "history"; date: string; item: HistoryItem }
  | { kind: "comment"; date: string; id: string; user: string; message: string }

function describe(item: HistoryItem): { icon: ReactNode; text: ReactNode } {
  const to = item.to.trim().toLowerCase()
  if (to.startsWith("arquivad")) return { icon: <PiArchiveBold />, text: "finalizou e arquivou o chamado" }
  if (to.startsWith("desarq") || to.startsWith("desaq")) return { icon: <PiArrowCounterClockwiseBold />, text: "reabriu o chamado" }
  return {
    icon: <PiArrowRightBold />,
    text: (
      <>
        moveu de <span className="font-medium text-slate-700">{historyStatusLabel(item.from)}</span> para{" "}
        <span className="font-medium text-slate-700">{historyStatusLabel(item.to)}</span>
      </>
    ),
  }
}

function When({ date }: { date: string }) {
  return (
    <time dateTime={date} title={formatDateTime(date)} className="text-xs text-slate-400">
      {formatRelative(date)}
    </time>
  )
}

/** Comentários e mudanças do chamado numa linha do tempo só, do mais antigo ao mais novo */
export function TicketActivity({ ticket }: { ticket: TaskT }) {
  const created: Entry = { kind: "created", date: ticket.createdAt }
  const entries: Entry[] = [
    created,
    ...(ticket.history ?? []).map((item): Entry => ({ kind: "history", date: item.date, item })),
    ...(ticket.comments ?? []).map((c): Entry => ({ kind: "comment", date: c.date, id: c.id, user: c.user, message: c.message })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  return (
    <ol className="relative space-y-4 before:absolute before:bottom-3 before:left-[13px] before:top-3 before:w-px before:bg-slate-200">
      {entries.map((entry, index) => {
        if (entry.kind === "comment") {
          return (
            <li key={entry.id} className="relative flex gap-3">
              <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary ring-4 ring-white">
                {getInitials(entry.user) || "?"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-semibold text-slate-800">{entry.user}</span>
                  <When date={entry.date} />
                </p>
                <p className="mt-1.5 whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-700">
                  {entry.message}
                </p>
              </div>
            </li>
          )
        }

        const { icon, text } =
          entry.kind === "created"
            ? {
                icon: <PiFlagBold />,
                text: (
                  <>
                    Chamado aberto para <span className="font-medium text-slate-700">{ticket.solicitante}</span>
                  </>
                ),
              }
            : describe(entry.item)
        return (
          <li key={`${entry.kind}-${index}`} className="relative flex items-center gap-3">
            <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[13px] text-slate-500 ring-4 ring-white" aria-hidden="true">
              {icon}
            </span>
            <p className="min-w-0 flex-1 text-sm text-slate-500">
              {entry.kind === "history" && <span className="font-medium text-slate-700">{entry.item.user} </span>}
              {text} <When date={entry.date} />
            </p>
          </li>
        )
      })}
    </ol>
  )
}
