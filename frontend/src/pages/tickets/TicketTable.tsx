import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PriorityBadge, SlaText, StatusBadge } from "@/components/tickets/TicketBadges"
import { formatDateTime, formatRelative } from "@/lib/format"
import type { TaskT } from "@/types"

interface TicketTableProps {
  tickets: TaskT[]
  archived: boolean
  loading: boolean
  onOpen: (id: string) => void
}

/** Lista de chamados: tabela a partir de 768 px, cartões empilhados no celular */
export function TicketTable({ tickets, archived, loading, onOpen }: TicketTableProps) {
  if (loading) return <TableSkeleton />

  return (
    <>
      <div className="hidden md:block">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[112px] pl-5">Prioridade</TableHead>
              <TableHead>Chamado</TableHead>
              <TableHead className="hidden w-[220px] lg:table-cell xl:w-[250px]">Solicitante</TableHead>
              <TableHead className="hidden w-[170px] lg:table-cell">Status</TableHead>
              <TableHead className="w-[160px]">{archived ? "Finalizado" : "Prazo"}</TableHead>
              <TableHead className="hidden w-[120px] pr-5 xl:table-cell">Aberto</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tickets.map((t) => (
              <TableRow key={t.id} onClick={() => onOpen(t.id)} className="cursor-pointer">
                <TableCell className="pl-5">
                  <PriorityBadge priority={t.prioridade} />
                </TableCell>
                <TableCell>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onOpen(t.id)
                    }}
                    className="block max-w-full truncate text-left font-semibold text-slate-900 hover:text-primary focus-visible:text-primary focus-visible:underline focus-visible:outline-none"
                  >
                    {t.titulo}
                  </button>
                  <span className="block truncate text-xs text-slate-500">
                    <span className="font-mono tabular-nums">{t.protocolo}</span>
                    {t.category && ` · ${t.category.descricao}`}
                    <span className="lg:hidden"> · {t.solicitante}</span>
                  </span>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <span className="block truncate font-medium text-slate-800">{t.solicitante}</span>
                  <span className="block truncate text-xs text-slate-500">{t.departamento}</span>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <StatusBadge ticket={t} />
                </TableCell>
                <TableCell>
                  {archived ? (
                    <span className="text-sm tabular-nums text-slate-600" title={t.updatedAt && formatDateTime(t.updatedAt)}>
                      {t.updatedAt ? formatRelative(t.updatedAt) : "—"}
                    </span>
                  ) : (
                    <SlaText sla={t.sla} />
                  )}
                </TableCell>
                <TableCell className="hidden pr-5 text-sm text-slate-500 xl:table-cell" title={formatDateTime(t.createdAt)}>
                  {formatRelative(t.createdAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="divide-y divide-slate-100 md:hidden">
        {tickets.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => onOpen(t.id)}
              className="flex w-full flex-col gap-1.5 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
            >
              <span className="flex items-center gap-2">
                <PriorityBadge priority={t.prioridade} />
                <StatusBadge ticket={t} />
              </span>
              <span className="line-clamp-2 font-semibold text-slate-900">{t.titulo}</span>
              <span className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-xs text-slate-500">{t.solicitante}</span>
                {archived ? (
                  <span className="shrink-0 text-xs text-slate-500">{t.updatedAt ? formatRelative(t.updatedAt) : ""}</span>
                ) : (
                  <SlaText sla={t.sla} className="shrink-0 text-xs" />
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function TableSkeleton() {
  return (
    <div className="divide-y divide-slate-100" aria-label="Carregando chamados">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-3.5">
          <Skeleton className="h-5 w-16 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="hidden h-5 w-28 rounded-full md:block" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  )
}
