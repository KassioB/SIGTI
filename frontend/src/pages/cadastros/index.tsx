import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router"
import axios from "axios"
import {
  PiArrowCounterClockwiseBold,
  PiCaretLeftBold,
  PiCaretRightBold,
  PiDesktopBold,
  PiDotsThreeBold,
  PiFunnelXBold,
  PiListMagnifyingGlassBold,
  PiMagnifyingGlassBold,
  PiPencilSimpleBold,
  PiPlusBold,
  PiProhibitBold,
  PiTagBold,
  PiTrayBold,
  PiWarningCircleBold,
} from "react-icons/pi"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyState } from "@/components/EmptyState"
import { FacetFilter } from "@/components/FacetFilter"
import { LookupForm } from "@/components/lookups/LookupForm"
import { PageBody, PageHeader } from "@/components/PageHeader"
import { PageTabs } from "@/components/PageTabs"
import { useLookup, useLookupMutations } from "@/hooks/useLookups"
import { useToast } from "@/hooks/useToast"
import { LOOKUP_KINDS, LOOKUPS, lookupDetail, lookupName } from "@/lib/lookups"
import { cn } from "@/lib/utils"
import type { LookupItem, LookupKind } from "@/services/lookups"
import { getInitials } from "@/utils/initials"

const PAGE_SIZE = 20

const unitOf = (item: LookupItem) => ("unidade" in item ? item.unidade : "")

export default function CadastrosPage() {
  const navigate = useNavigate()
  const { showMessage } = useToast()
  const [params, setParams] = useSearchParams()
  const tipo = params.get("tipo") as LookupKind | null
  const kind: LookupKind = tipo && LOOKUP_KINDS.includes(tipo) ? tipo : "requesters"
  const config = LOOKUPS[kind]

  const [search, setSearch] = useState("")
  const [units, setUnits] = useState<string[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<LookupItem | "novo" | null>(null)

  const lists = {
    requesters: useLookup("requesters", true),
    categories: useLookup("categories", true),
    equipments: useLookup("equipments", true),
  }
  const { items, isLoading, isError, refetch } = lists[kind]
  const { create, update } = useLookupMutations(kind)

  const activeCount = (k: LookupKind) => lists[k].items.filter((item) => item.ativo !== false).length
  const unitCounts = new Map<string, number>()
  for (const item of items) if (unitOf(item)) unitCounts.set(unitOf(item), (unitCounts.get(unitOf(item)) ?? 0) + 1)
  const unitOptions = [...unitCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
    .map(([value, count]) => ({ value, label: value, count }))

  const q = search.trim().toLowerCase()
  const visible = items
    .filter((item) => showInactive || item.ativo !== false)
    .filter((item) => units.length === 0 || units.includes(unitOf(item)))
    .filter((item) => !q || `${lookupName(item)} ${lookupDetail(item)} ${"setor" in item ? item.setor : ""}`.toLowerCase().includes(q))
    .sort((a, b) => lookupName(a).localeCompare(lookupName(b), "pt-BR"))

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageItems = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const filtering = search.trim() !== "" || units.length > 0

  const changeKind = (next: string) => {
    setParams({ tipo: next }, { replace: true })
    setSearch("")
    setUnits([])
    setPage(1)
  }

  const clearFilters = () => {
    setSearch("")
    setUnits([])
    setPage(1)
  }

  const toggleActive = (item: LookupItem) => {
    const ativo = item.ativo === false
    update.mutate(
      { id: item.id, values: { ativo } },
      {
        onSuccess: () =>
          showMessage(ativo ? `"${lookupName(item)}" voltou para as listas.` : `"${lookupName(item)}" não aparece mais nas listas de escolha.`, "success"),
        onError: () => showMessage("Não foi possível salvar. Tente de novo.", "error"),
      },
    )
  }

  const save = async (values: Record<string, string>) => {
    try {
      if (editing === "novo") {
        await create.mutateAsync(values)
        showMessage(`Cadastro de "${values[config.fields[0].name]}" salvo.`, "success")
      } else if (editing) {
        await update.mutateAsync({ id: editing.id, values })
        showMessage("Alterações salvas.", "success")
      }
      setEditing(null)
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.error : null
      showMessage(message || "Não foi possível salvar. Tente de novo.", "error")
    }
  }

  const seeTickets = (item: LookupItem) => navigate(`/chamados?${config.ticketParam}=${item.id}`)
  const hasUnit = kind !== "categories"

  return (
    <div className="min-h-full">
      <PageHeader
        title="Cadastros"
        description="Solicitantes, categorias e equipamentos usados ao abrir chamados. Inativar tira o item das listas sem apagar o histórico."
        actions={
          <Button onClick={() => setEditing("novo")}>
            <PiPlusBold aria-hidden="true" />
            {config.newLabel}
          </Button>
        }
      >
        <PageTabs
          label="Tipo de cadastro"
          value={kind}
          onChange={changeKind}
          items={LOOKUP_KINDS.map((k) => ({ value: k, label: LOOKUPS[k].plural, count: lists[k].isLoading ? undefined : activeCount(k) }))}
        />
      </PageHeader>

      <PageBody className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative w-full md:max-w-xs">
            <PiMagnifyingGlassBold className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={`Buscar ${config.plural.toLowerCase()}`}
              aria-label={`Buscar ${config.plural.toLowerCase()}`}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasUnit && unitOptions.length > 1 && (
              <FacetFilter
                title="Unidade"
                options={unitOptions}
                selected={units}
                searchable={unitOptions.length > 6}
                onChange={(values) => {
                  setUnits(values)
                  setPage(1)
                }}
              />
            )}
            {filtering && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-slate-600">
                <PiFunnelXBold aria-hidden="true" />
                Limpar
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2 md:ml-auto">
            <Switch id="mostrar-inativos" checked={showInactive} onCheckedChange={setShowInactive} />
            <Label htmlFor="mostrar-inativos" className="cursor-pointer font-normal text-slate-600">
              Mostrar inativos
            </Label>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {isError ? (
            <EmptyState
              tone="error"
              icon={<PiWarningCircleBold />}
              title="Não foi possível carregar os cadastros"
              description="Verifique a conexão e tente de novo."
              action={<Button variant="outline" onClick={() => refetch()}>Tentar de novo</Button>}
            />
          ) : isLoading ? (
            <ListSkeleton />
          ) : visible.length === 0 ? (
            items.length === 0 ? (
              <EmptyState
                icon={<PiTrayBold />}
                title={config.emptyText}
                description="O que for cadastrado aqui aparece no formulário de novo chamado."
                action={
                  <Button onClick={() => setEditing("novo")}>
                    <PiPlusBold aria-hidden="true" />
                    {config.newLabel}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<PiFunnelXBold />}
                title="Nada encontrado"
                description={showInactive ? "Tente outra busca." : "Tente outra busca ou mostre também os inativos."}
                action={filtering && <Button variant="outline" onClick={clearFilters}>Limpar filtros</Button>}
              />
            )
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-5">{kind === "categories" ? "Descrição" : "Nome"}</TableHead>
                      {hasUnit && <TableHead className="hidden lg:table-cell">Setor</TableHead>}
                      {hasUnit && <TableHead>Unidade</TableHead>}
                      <TableHead className="w-[110px] text-right">Chamados</TableHead>
                      <TableHead className="w-[110px]">Situação</TableHead>
                      <TableHead className="w-[60px] pr-5">
                        <span className="sr-only">Ações</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageItems.map((item) => {
                      const inactive = item.ativo === false
                      return (
                        <TableRow key={item.id} className={cn(inactive && "text-slate-400")}>
                          <TableCell className="pl-5">
                            <ItemName kind={kind} item={item} />
                          </TableCell>
                          {hasUnit && <TableCell className="hidden lg:table-cell">{"setor" in item ? item.setor : ""}</TableCell>}
                          {hasUnit && <TableCell>{unitOf(item)}</TableCell>}
                          <TableCell className="text-right tabular-nums">{item._count?.tickets ?? 0}</TableCell>
                          <TableCell>
                            {inactive ? <InactiveBadge /> : <span className="text-sm text-slate-600">Ativo</span>}
                          </TableCell>
                          <TableCell className="pr-5 text-right">
                            <RowActions item={item} onEdit={() => setEditing(item)} onSeeTickets={() => seeTickets(item)} onToggle={() => toggleActive(item)} />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              <ul className="divide-y divide-slate-100 md:hidden">
                {pageItems.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <ItemName kind={kind} item={item} />
                      <p className="mt-1 flex items-center gap-2 pl-11 text-xs text-slate-500">
                        <span className="tabular-nums">{item._count?.tickets ?? 0} chamados</span>
                        {item.ativo === false && <InactiveBadge />}
                      </p>
                    </div>
                    <RowActions item={item} onEdit={() => setEditing(item)} onSeeTickets={() => seeTickets(item)} onToggle={() => toggleActive(item)} />
                  </li>
                ))}
              </ul>

              <footer className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
                <span className="tabular-nums">
                  {visible.length <= PAGE_SIZE
                    ? `${visible.length} ${visible.length === 1 ? "item" : "itens"}`
                    : `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, visible.length)} de ${visible.length}`}
                </span>
                {pageCount > 1 && (
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" className="w-9 px-0" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Página anterior">
                      <PiCaretLeftBold aria-hidden="true" />
                    </Button>
                    <span className="px-2 tabular-nums">
                      {currentPage} de {pageCount}
                    </span>
                    <Button variant="outline" size="sm" className="w-9 px-0" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} aria-label="Próxima página">
                      <PiCaretRightBold aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </footer>
            </>
          )}
        </div>
      </PageBody>

      <Sheet open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
          <SheetHeader className="border-b border-slate-200 px-6 pb-4 pt-6 text-left">
            <SheetTitle>{editing === "novo" ? config.newLabel : `Editar ${config.singular}`}</SheetTitle>
            <SheetDescription>
              {editing === "novo" ? "Fica disponível para todos os chamados." : "A mudança aparece também nos chamados antigos."}
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {editing && (
              <LookupForm
                key={editing === "novo" ? "novo" : editing.id}
                kind={kind}
                formId="cadastro-form"
                item={editing === "novo" ? null : editing}
                onSubmit={save}
              />
            )}
          </div>
          <SheetFooter className="gap-2 border-t border-slate-200 px-6 py-4 sm:gap-0">
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="cadastro-form" disabled={create.isPending || update.isPending}>
              {create.isPending || update.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function ItemName({ kind, item }: { kind: LookupKind; item: LookupItem }) {
  const detail = lookupDetail(item)
  return (
    <div className="flex min-w-0 items-center gap-3">
      {kind === "requesters" ? (
        <Avatar className="size-8">
          <AvatarFallback>{getInitials(lookupName(item))}</AvatarFallback>
        </Avatar>
      ) : (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500" aria-hidden="true">
          {kind === "equipments" ? <PiDesktopBold /> : <PiTagBold />}
        </span>
      )}
      <div className="min-w-0">
        <p className={cn("truncate font-medium", item.ativo === false ? "text-slate-400" : "text-slate-900")}>{lookupName(item)}</p>
        {kind === "requesters" && "cargo" in item && <p className="truncate text-xs text-slate-500">{item.cargo}</p>}
        {kind === "equipments" && "marcaModelo" in item && <p className="truncate text-xs text-slate-500">{item.marcaModelo}</p>}
        {kind === "categories" && detail && <p className="truncate text-xs text-slate-500">{detail}</p>}
      </div>
    </div>
  )
}

function InactiveBadge() {
  return <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">Inativo</span>
}

function RowActions({ item, onEdit, onSeeTickets, onToggle }: { item: LookupItem; onEdit: () => void; onSeeTickets: () => void; onToggle: () => void }) {
  const inactive = item.ativo === false
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="w-9 px-0" aria-label={`Ações de ${lookupName(item)}`}>
          <PiDotsThreeBold className="!size-5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={onEdit}>
          <PiPencilSimpleBold aria-hidden="true" />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onSeeTickets}>
          <PiListMagnifyingGlassBold aria-hidden="true" />
          Ver chamados
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onToggle}>
          {inactive ? <PiArrowCounterClockwiseBold aria-hidden="true" /> : <PiProhibitBold aria-hidden="true" />}
          {inactive ? "Reativar" : "Inativar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-slate-100" aria-label="Carregando cadastros">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-5 py-3.5">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  )
}
