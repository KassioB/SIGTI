import { useMemo, useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router"
import {
  PiCaretLeftBold,
  PiCaretRightBold,
  PiFunnelXBold,
  PiKanbanBold,
  PiListBulletsBold,
  PiMagnifyingGlassBold,
  PiPlusBold,
  PiTrayBold,
  PiWarningCircleBold,
  PiXBold,
} from "react-icons/pi"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { EmptyState } from "@/components/EmptyState"
import { FacetFilter } from "@/components/FacetFilter"
import { PageBody, PageHeader } from "@/components/PageHeader"
import { PageTabs } from "@/components/PageTabs"
import { TicketSheet } from "@/components/tickets/TicketSheet"
import { useAuth } from "@/hooks/useAuth"
import { useLookup } from "@/hooks/useLookups"
import { useTicketMutations } from "@/hooks/useTicketMutations"
import { useTickets } from "@/hooks/useTickets"
import { useToast } from "@/hooks/useToast"
import { OPEN_STATUSES, PRIORITIES, PRIORITY_META, STATUS_META, statusMeta, type OpenStatus } from "@/lib/ticket-meta"
import type { TaskT } from "@/types"
import { TicketBoard } from "./TicketBoard"
import { TicketTable } from "./TicketTable"
import { NO_CATEGORY, SORTS, applyFilters, countBy, sortTickets, useTicketFilters, type SortKey } from "./useTicketFilters"

const PAGE_SIZE = 25
const VIEW_KEY = "@atendo:chamados:visao"

type View = "lista" | "quadro"

const SORT_DESCRIPTIONS: Record<SortKey, string> = {
  prioridade: "por prioridade e, dentro dela, os mais atrasados primeiro",
  prazo: "pelo prazo mais próximo",
  recentes: "dos mais recentes aos mais antigos",
  antigos: "dos mais antigos aos mais recentes",
}

export default function TicketsPage() {
  const { ticketId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, hasPermission } = useAuth()
  const { showMessage } = useToast()
  const { updateStatus } = useTicketMutations()
  const { params, filters, update, clear, activeCount } = useTicketFilters()

  const isAdmin = hasPermission("ADMIN")
  const archived = isAdmin && params.get("aba") === "arquivados"
  // O quadro é a visão padrão; a lista fica para quem escolheu antes
  const [view, setView] = useState<View>(() => (localStorage.getItem(VIEW_KEY) === "lista" ? "lista" : "quadro"))
  const showBoard = view === "quadro" && !archived
  const sort = (params.get("ordem") as SortKey | null) ?? (archived ? "recentes" : "prioridade")

  const { data: tickets = [], isLoading, isError, refetch } = useTickets(archived)
  const { data: openTickets } = useTickets(false)

  // Nomes dos filtros que chegam da tela de cadastros ("Ver chamados")
  const { items: requesters } = useLookup("requesters", true, !!filters.solicitante)
  const { items: equipments } = useLookup("equipments", true, !!filters.equipamento)
  const requesterName = requesters.find((r) => r.id === filters.solicitante)?.nome
  const equipmentName = equipments.find((e) => e.id === filters.equipamento)?.nome

  // No quadro, as colunas já separam por status e os cards seguem a prioridade e o atraso
  const visible = useMemo(
    () => sortTickets(applyFilters(tickets, filters, { ignoreStatus: showBoard || archived }), showBoard ? "prioridade" : sort),
    [tickets, filters, sort, showBoard, archived],
  )
  // Contagens das opções: o que sobraria com os outros filtros aplicados
  const forCounts = useMemo(() => applyFilters(tickets, { ...filters, prioridade: [], categoria: [], status: [] }), [tickets, filters])

  const priorityCounts = countBy(forCounts, (t) => t.prioridade)
  const statusCounts = countBy(forCounts, (t) => t.status)
  const categoryCounts = countBy(forCounts, (t) => t.categoryId ?? NO_CATEGORY)
  const categoryNames = new Map<string, string>()
  for (const t of tickets) categoryNames.set(t.categoryId ?? NO_CATEGORY, t.category?.descricao ?? "Sem categoria")
  const categoryOptions = [...categoryNames.entries()]
    .sort(([a, x], [b, y]) => (a === NO_CATEGORY ? 1 : b === NO_CATEGORY ? -1 : x.localeCompare(y, "pt-BR")))
    .map(([value, label]) => ({ value, label, count: categoryCounts.get(value) ?? 0 }))

  const page = Math.max(1, Number(params.get("pagina")) || 1)
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageItems = showBoard ? visible : visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const openTicket = (id: string) => navigate({ pathname: `/chamados/${id}`, search: location.search })
  const closeTicket = () => navigate({ pathname: "/chamados", search: location.search })

  const changeView = (next: string) => {
    if (next !== "lista" && next !== "quadro") return
    setView(next)
    localStorage.setItem(VIEW_KEY, next)
  }

  const moveTicket = (ticket: TaskT, target: OpenStatus) =>
    updateStatus.mutate(
      {
        cardId: ticket.id,
        targetColumnId: target,
        history: {
          from: statusMeta(ticket).historyLabel,
          to: STATUS_META[target].historyLabel,
          user: user?.username ?? "desconhecido",
          date: new Date().toISOString(),
        },
      },
      { onError: () => showMessage("Não foi possível mover o chamado. Tente de novo.", "error") },
    )

  const openCount = openTickets?.length
  const description = isLoading
    ? "Carregando chamados..."
    : archived
      ? `${tickets.length} ${tickets.length === 1 ? "chamado finalizado" : "chamados finalizados"}`
      : `${tickets.length} ${tickets.length === 1 ? "chamado aberto" : "chamados abertos"}, ${SORT_DESCRIPTIONS[showBoard ? "prioridade" : sort]}`

  return (
    <div className="min-h-full">
      <PageHeader
        title="Chamados"
        description={description}
        actions={
          <Button asChild>
            <Link to="/chamados/novo">
              <PiPlusBold aria-hidden="true" />
              Novo chamado
            </Link>
          </Button>
        }
      >
        {isAdmin && (
          <PageTabs
            label="Situação dos chamados"
            value={archived ? "arquivados" : "abertos"}
            onChange={(value) => update({ aba: value === "arquivados" ? "arquivados" : null, status: null, ordem: null })}
            items={[
              { value: "abertos", label: "Abertos", count: openCount },
              { value: "arquivados", label: "Arquivados" },
            ]}
          />
        )}
      </PageHeader>

      <PageBody className="space-y-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative w-full xl:max-w-xs">
            <PiMagnifyingGlassBold className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input
              type="search"
              value={filters.q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="Buscar por título, protocolo ou pessoa"
              aria-label="Buscar chamados"
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FacetFilter
              title="Prioridade"
              selected={filters.prioridade}
              onChange={(values) => update({ prioridade: values })}
              options={PRIORITIES.map((p) => ({ value: p, label: p, dot: PRIORITY_META[p].dot, count: priorityCounts.get(p) ?? 0 }))}
            />
            {!archived && !showBoard && (
              <FacetFilter
                title="Status"
                selected={filters.status}
                onChange={(values) => update({ status: values })}
                options={OPEN_STATUSES.map((s) => ({
                  value: s,
                  label: STATUS_META[s].label,
                  dot: STATUS_META[s].dot,
                  count: statusCounts.get(s) ?? 0,
                }))}
              />
            )}
            <FacetFilter
              title="Categoria"
              searchable={categoryOptions.length > 6}
              selected={filters.categoria}
              onChange={(values) => update({ categoria: values })}
              options={categoryOptions}
            />
            {filters.solicitante && (
              <FilterChip label={`Solicitante: ${requesterName ?? "..."}`} onRemove={() => update({ solicitante: null })} />
            )}
            {filters.equipamento && (
              <FilterChip label={`Equipamento: ${equipmentName ?? "..."}`} onRemove={() => update({ equipamento: null })} />
            )}
            {(activeCount > 0 || filters.q) && (
              <Button variant="ghost" size="sm" onClick={clear} className="text-slate-600">
                <PiFunnelXBold aria-hidden="true" />
                Limpar
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 xl:ml-auto">
            {!showBoard && (
              <Select value={sort} onValueChange={(value) => update({ ordem: value })}>
                <SelectTrigger className="h-9 min-w-0 flex-1 bg-white sm:w-[190px] sm:flex-none" aria-label="Ordenar">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORTS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {!archived && (
              <ToggleGroup
                type="single"
                value={view}
                onValueChange={changeView}
                className="ml-auto shrink-0 rounded-xl bg-slate-200/60 p-0.5 xl:ml-0"
                aria-label="Visualização"
              >
                <ToggleGroupItem value="lista" size="sm" aria-label="Lista" className="gap-1.5 px-3">
                  <PiListBulletsBold aria-hidden="true" />
                  <span className="hidden sm:inline">Lista</span>
                </ToggleGroupItem>
                <ToggleGroupItem value="quadro" size="sm" aria-label="Quadro" className="gap-1.5 px-3">
                  <PiKanbanBold aria-hidden="true" />
                  <span className="hidden sm:inline">Quadro</span>
                </ToggleGroupItem>
              </ToggleGroup>
            )}
          </div>
        </div>

        {isError ? (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <EmptyState
              tone="error"
              icon={<PiWarningCircleBold />}
              title="Não foi possível carregar os chamados"
              description="Verifique a conexão e tente de novo."
              action={<Button variant="outline" onClick={() => refetch()}>Tentar de novo</Button>}
            />
          </div>
        ) : !isLoading && visible.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            {tickets.length === 0 ? (
              <EmptyState
                icon={<PiTrayBold />}
                title={archived ? "Nenhum chamado arquivado" : "Nenhum chamado aberto"}
                description={archived ? "Chamados finalizados aparecem aqui." : "Quando alguém pedir ajuda, o chamado aparece aqui."}
                action={
                  !archived && (
                    <Button asChild>
                      <Link to="/chamados/novo">
                        <PiPlusBold aria-hidden="true" />
                        Novo chamado
                      </Link>
                    </Button>
                  )
                }
              />
            ) : (
              <EmptyState
                icon={<PiFunnelXBold />}
                title="Nenhum chamado com esses filtros"
                description="Tente outra busca ou remova algum filtro."
                action={<Button variant="outline" onClick={clear}>Limpar filtros</Button>}
              />
            )}
          </div>
        ) : showBoard ? (
          <TicketBoard tickets={pageItems} loading={isLoading} onOpen={openTicket} onMove={moveTicket} />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <TicketTable tickets={pageItems} archived={archived} loading={isLoading} onOpen={openTicket} />
            {!isLoading && (
              <footer className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
                <span className="tabular-nums">
                  {visible.length <= PAGE_SIZE
                    ? `${visible.length} ${visible.length === 1 ? "chamado" : "chamados"}`
                    : `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, visible.length)} de ${visible.length}`}
                </span>
                {pageCount > 1 && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-9 px-0"
                      disabled={currentPage === 1}
                      onClick={() => update({ pagina: String(currentPage - 1) })}
                      aria-label="Página anterior"
                    >
                      <PiCaretLeftBold aria-hidden="true" />
                    </Button>
                    <span className="px-2 tabular-nums">
                      {currentPage} de {pageCount}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-9 px-0"
                      disabled={currentPage === pageCount}
                      onClick={() => update({ pagina: String(currentPage + 1) })}
                      aria-label="Próxima página"
                    >
                      <PiCaretRightBold aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </footer>
            )}
          </div>
        )}
      </PageBody>

      <TicketSheet ticketId={ticketId ?? null} onClose={closeTicket} />
    </div>
  )
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex h-9 items-center gap-1 rounded-xl border border-primary/40 bg-white pl-3 pr-1 text-sm font-medium text-slate-800">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        aria-label={`Remover filtro ${label}`}
      >
        <PiXBold aria-hidden="true" />
      </button>
    </span>
  )
}
