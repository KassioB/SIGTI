import { useState } from "react"
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core"
import { Skeleton } from "@/components/ui/skeleton"
import { PriorityBadge, SlaText } from "@/components/tickets/TicketBadges"
import { OPEN_STATUSES, STATUS_META, type OpenStatus } from "@/lib/ticket-meta"
import { cn } from "@/lib/utils"
import type { TaskT } from "@/types"

/** Cor leve de cada coluna, nos tons do status, para separar as etapas de relance */
const COLUMN_TONE: Record<OpenStatus, { column: string; count: string }> = {
  backlog: { column: "border-slate-200 bg-slate-100", count: "bg-slate-200/80 text-slate-600" },
  pending: { column: "border-primary/20 bg-primary/[0.08]", count: "bg-primary/10 text-primary-dark" },
  todo: { column: "border-waiting/25 bg-waiting-soft/60", count: "bg-waiting-soft text-waiting-foreground" },
}

interface TicketBoardProps {
  tickets: TaskT[]
  loading: boolean
  onOpen: (id: string) => void
  onMove: (ticket: TaskT, target: OpenStatus) => void
}

/** Quadro por etapa. Arrastar muda o status; clicar abre o chamado. */
export function TicketBoard({ tickets, loading, onOpen, onMove }: TicketBoardProps) {
  const [dragging, setDragging] = useState<TaskT | null>(null)
  const sensors = useSensors(
    // Uma distância mínima separa o clique (abrir) do arraste (mover)
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  )

  const handleStart = (event: DragStartEvent) => setDragging(tickets.find((t) => t.id === event.active.id) ?? null)

  const handleEnd = (event: DragEndEvent) => {
    setDragging(null)
    const ticket = tickets.find((t) => t.id === event.active.id)
    const target = event.over?.id as OpenStatus | undefined
    if (ticket && target && ticket.status !== target) onMove(ticket, target)
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleStart} onDragEnd={handleEnd} onDragCancel={() => setDragging(null)}>
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:scroll-px-0 sm:px-0 md:grid md:grid-cols-3 md:overflow-visible">
        {OPEN_STATUSES.map((status) => (
          <BoardColumn
            key={status}
            status={status}
            tickets={tickets.filter((t) => t.status === status)}
            loading={loading}
            onOpen={onOpen}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>{dragging && <CardBody ticket={dragging} lifted />}</DragOverlay>
    </DndContext>
  )
}

function BoardColumn({ status, tickets, loading, onOpen }: { status: OpenStatus; tickets: TaskT[]; loading: boolean; onOpen: (id: string) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  const meta = STATUS_META[status]
  const tone = COLUMN_TONE[status]

  return (
    <section className="flex w-[82vw] max-w-[340px] shrink-0 snap-start flex-col md:w-auto md:max-w-none" aria-label={meta.label}>
      <header className="mb-2 flex items-center gap-2 px-1">
        <span className={cn("size-2 rounded-full", meta.dot)} aria-hidden="true" />
        <h2 className="text-sm font-semibold text-slate-800">{meta.label}</h2>
        <span className={cn("rounded-full px-1.5 py-px text-xs font-semibold tabular-nums", tone.count)}>
          {loading ? "–" : tickets.length}
        </span>
      </header>
      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-[240px] flex-1 flex-col gap-2 rounded-2xl border p-2 transition-shadow",
          tone.column,
          isOver && "ring-2 ring-primary/30",
        )}
      >
        {loading ? (
          Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-[104px] rounded-xl bg-white" />)
        ) : tickets.length === 0 ? (
          <p className="m-auto px-4 py-8 text-center text-sm text-slate-400">Nenhum chamado aqui. Arraste um card para mudar a etapa.</p>
        ) : (
          tickets.map((t) => <BoardCard key={t.id} ticket={t} onOpen={onOpen} />)
        )}
      </div>
    </section>
  )
}

function BoardCard({ ticket, onOpen }: { ticket: TaskT; onOpen: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: ticket.id })

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`${ticket.titulo}. Abrir chamado`}
      onClick={() => onOpen(ticket.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onOpen(ticket.id)
        }
      }}
      className={cn(
        "cursor-pointer touch-manipulation rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
        isDragging && "opacity-40",
      )}
    >
      <CardBody ticket={ticket} />
    </div>
  )
}

function CardBody({ ticket, lifted = false }: { ticket: TaskT; lifted?: boolean }) {
  return (
    <article
      className={cn(
        "space-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:border-slate-300",
        lifted && "rotate-1 cursor-grabbing shadow-lg",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <PriorityBadge priority={ticket.prioridade} />
        <SlaText sla={ticket.sla} className="text-xs" />
      </div>
      <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900">{ticket.titulo}</h3>
      <p className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
        <span className="shrink-0 font-mono text-[11px] tabular-nums">{ticket.protocolo}</span>
        <span aria-hidden="true">·</span>
        <span className="truncate">{ticket.solicitante}</span>
      </p>
    </article>
  )
}
