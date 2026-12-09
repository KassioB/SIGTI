import { useState, type FormEvent, type ReactNode } from "react"
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query"
import axios from "axios"
import { v4 as uuidv4 } from "uuid"
import {
  PiArchiveBold,
  PiArrowCounterClockwiseBold,
  PiCopyBold,
  PiDotsThreeBold,
  PiLinkBold,
  PiPaperPlaneRightBold,
  PiPencilSimpleBold,
  PiTrashBold,
  PiWarningCircleBold,
} from "react-icons/pi"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { EmptyState } from "@/components/EmptyState"
import { useAuth } from "@/hooks/useAuth"
import { useTicketMutations } from "@/hooks/useTicketMutations"
import { useToast } from "@/hooks/useToast"
import { formatDateTime, formatDuration, formatRelative } from "@/lib/format"
import { OPEN_STATUSES, PRIORITIES, PRIORITY_META, STATUS_META, statusMeta, type OpenStatus } from "@/lib/ticket-meta"
import { cn } from "@/lib/utils"
import { ticketsService } from "@/services/tickets"
import type { TaskT } from "@/types"
import { EditTicketDialog } from "./EditTicketDialog"
import { TicketActivity } from "./TicketActivity"
import { TicketAttachment } from "./TicketAttachment"
import { SlaText, StatusBadge } from "./TicketBadges"

interface TicketSheetProps {
  /** Chamado aberto no painel; null fecha */
  ticketId: string | null
  onClose: () => void
}

/** Painel lateral do chamado, usado na lista, no quadro e no painel de indicadores */
export function TicketSheet({ ticketId, onClose }: TicketSheetProps) {
  // Mantém o último chamado na tela enquanto o painel fecha
  const [shownId, setShownId] = useState(ticketId)
  if (ticketId && ticketId !== shownId) setShownId(ticketId)

  return (
    <Sheet open={ticketId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        {shownId && <TicketDetail key={shownId} ticketId={shownId} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  )
}

/** O chamado que já está na lista aparece na hora; a versão completa chega em seguida */
const cachedTicket = (queryClient: QueryClient, id: string) =>
  queryClient
    .getQueriesData<TaskT[]>({ queryKey: ["tickets"] })
    .flatMap(([, list]) => list ?? [])
    .find((t) => t.id === id)

function TicketDetail({ ticketId, onClose }: { ticketId: string; onClose: () => void }) {
  const queryClient = useQueryClient()
  const { data: ticket, isError, error, refetch } = useQuery({
    queryKey: ["ticket", ticketId],
    queryFn: () => ticketsService.getTicket(ticketId),
    placeholderData: () => cachedTicket(queryClient, ticketId),
  })

  if (!ticket) {
    if (isError) {
      const notFound = axios.isAxiosError(error) && error.response?.status === 404
      return (
        <>
          <SheetTitle className="sr-only">Chamado</SheetTitle>
          <EmptyState
            className="my-auto"
            tone="error"
            icon={<PiWarningCircleBold />}
            title={notFound ? "Chamado não encontrado" : "Não foi possível abrir o chamado"}
            description={notFound ? "Ele pode ter sido excluído." : "Verifique a conexão e tente de novo."}
            action={
              notFound ? (
                <Button variant="outline" onClick={onClose}>Fechar</Button>
              ) : (
                <Button variant="outline" onClick={() => refetch()}>Tentar de novo</Button>
              )
            }
          />
        </>
      )
    }
    return <DetailSkeleton />
  }

  return <TicketView ticket={ticket} onClose={onClose} />
}

function DetailSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <SheetTitle className="sr-only">Carregando chamado</SheetTitle>
      <div className="space-y-3">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    </div>
  )
}

function Property({ label, children, detail }: { label: string; children: ReactNode; detail?: ReactNode }) {
  return (
    <>
      <dt className="pt-0.5 text-sm text-slate-500">{label}</dt>
      <dd className="min-w-0 text-sm text-slate-800">
        <span className="block truncate font-medium">{children}</span>
        {detail && <span className="block truncate text-xs text-slate-500">{detail}</span>}
      </dd>
    </>
  )
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{children}</h3>
}

function TicketView({ ticket, onClose }: { ticket: TaskT; onClose: () => void }) {
  const { user } = useAuth()
  const { showMessage } = useToast()
  const { updateStatus, updateTicket, addComment, archiveTicket, deleteTicket } = useTicketMutations()
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [message, setMessage] = useState("")

  const currentUser = user?.username ?? "desconhecido"
  const archived = ticket.isArchived
  const status = statusMeta(ticket)

  const historyItem = (from: string, to: string) => ({ from, to, user: currentUser, date: new Date().toISOString() })

  const changeStatus = (next: string) => {
    if (next === ticket.status) return
    const target = STATUS_META[next as OpenStatus]
    updateStatus.mutate(
      { cardId: ticket.id, targetColumnId: next, history: historyItem(status.historyLabel, target.historyLabel) },
      {
        onSuccess: () => showMessage(`Status alterado para "${target.label}".`, "success"),
        onError: () => showMessage("Não foi possível mudar o status.", "error"),
      },
    )
  }

  const changePriority = (prioridade: string) => {
    if (prioridade === ticket.prioridade) return
    updateTicket.mutate(
      { id: ticket.id, changes: { prioridade } },
      {
        onSuccess: () => showMessage(`Prioridade alterada para ${prioridade}.`, "success"),
        onError: () => showMessage("Não foi possível mudar a prioridade.", "error"),
      },
    )
  }

  const copy = (text: string, done: string) =>
    navigator.clipboard
      ?.writeText(text)
      .then(() => showMessage(done, "success"))
      .catch(() => showMessage("Não foi possível copiar.", "error"))

  const toggleArchive = async () => {
    try {
      await archiveTicket.mutateAsync({
        id: ticket.id,
        history: archived ? historyItem("Arquivados", "Desarquivados") : historyItem(status.historyLabel, "Arquivados"),
      })
      showMessage(archived ? "Chamado reaberto." : "Chamado finalizado e arquivado.", "success")
      if (!archived) onClose()
    } catch {
      showMessage(archived ? "Não foi possível reabrir o chamado." : "Não foi possível arquivar o chamado.", "error")
    }
  }

  const remove = async () => {
    try {
      await deleteTicket.mutateAsync(ticket.id)
      showMessage("Chamado excluído.", "success")
      setConfirmDelete(false)
      onClose()
    } catch {
      showMessage("Não foi possível excluir o chamado.", "error")
    }
  }

  const sendComment = (event?: FormEvent) => {
    event?.preventDefault()
    const text = message.trim()
    if (!text) return
    setMessage("")
    addComment.mutate(
      { ticketId: ticket.id, comment: { id: uuidv4(), user: currentUser, message: text, date: new Date().toISOString() } },
      {
        onError: () => {
          setMessage(text)
          showMessage("Não foi possível enviar o comentário.", "error")
        },
      },
    )
  }

  const priorityTarget = PRIORITY_META[ticket.prioridade as keyof typeof PRIORITY_META]?.slaHours

  return (
    <>
      <SheetHeader className="space-y-3 border-b border-slate-200 px-6 pb-5 pt-6 text-left">
        <div className="flex items-center gap-1 pr-8 text-xs text-slate-500">
          <span className="font-mono tabular-nums">{ticket.protocolo}</span>
          <button
            type="button"
            onClick={() => copy(ticket.protocolo, "Protocolo copiado.")}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
            aria-label="Copiar protocolo"
          >
            <PiCopyBold aria-hidden="true" />
          </button>
        </div>
        <SheetTitle className="text-xl leading-snug">{ticket.titulo}</SheetTitle>
        <SheetDescription>
          Aberto {formatRelative(ticket.createdAt)} por {ticket.solicitante}
          {ticket.departamento ? `, ${ticket.departamento}` : ""}
        </SheetDescription>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {archived ? (
            <StatusBadge ticket={ticket} className="py-1.5" />
          ) : (
            <Select value={ticket.status} onValueChange={changeStatus}>
              <SelectTrigger className="h-9 w-auto min-w-[180px] gap-2" aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OPEN_STATUSES.map((value) => (
                  <SelectItem key={value} value={value}>
                    <span className="flex items-center gap-2">
                      <span className={cn("size-2 rounded-full", STATUS_META[value].dot)} aria-hidden="true" />
                      {STATUS_META[value].label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={ticket.prioridade} onValueChange={changePriority} disabled={archived}>
            <SelectTrigger className="h-9 w-auto min-w-[130px] gap-2" aria-label="Prioridade">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((value) => (
                <SelectItem key={value} value={value}>
                  <span className="flex items-center gap-2">
                    <span className={cn("size-2 rounded-full", PRIORITY_META[value].dot)} aria-hidden="true" />
                    {value}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="ml-auto flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={() => setEditing(true)} disabled={archived}>
              <PiPencilSimpleBold aria-hidden="true" />
              Editar
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="w-9 px-0" aria-label="Mais ações">
                  <PiDotsThreeBold className="!size-5" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onSelect={() => copy(`${window.location.origin}/chamados/${ticket.id}`, "Link copiado.")}>
                  <PiLinkBold aria-hidden="true" />
                  Copiar link
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={toggleArchive} disabled={archiveTicket.isPending}>
                  {archived ? <PiArrowCounterClockwiseBold aria-hidden="true" /> : <PiArchiveBold aria-hidden="true" />}
                  {archived ? "Reabrir chamado" : "Finalizar e arquivar"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => setConfirmDelete(true)}
                  className="text-destructive focus:bg-critical-soft focus:text-destructive"
                >
                  <PiTrashBold aria-hidden="true" />
                  Excluir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto">
        <div className="space-y-7 px-6 py-5">
          <dl className="grid grid-cols-[104px_minmax(0,1fr)] gap-x-4 gap-y-3">
            {ticket.sla && (
              <>
                <dt className="pt-0.5 text-sm text-slate-500">Prazo</dt>
                <dd className="min-w-0">
                  <SlaText sla={ticket.sla} />
                  {priorityTarget && (
                    <span className="block text-xs text-slate-500">
                      Meta de {formatDuration(priorityTarget)} para prioridade {ticket.prioridade.toLowerCase()}
                    </span>
                  )}
                </dd>
              </>
            )}
            <Property
              label="Solicitante"
              detail={ticket.requester ? `${ticket.requester.cargo} · ${ticket.requester.setor}, ${ticket.requester.unidade}` : ticket.departamento}
            >
              {ticket.requester?.nome ?? ticket.solicitante}
            </Property>
            <Property label="Categoria">{ticket.category?.descricao ?? <span className="text-slate-400">Sem categoria</span>}</Property>
            <Property label="Equipamento" detail={ticket.equipment?.marcaModelo}>
              {ticket.equipment?.nome ?? <span className="text-slate-400">Nenhum</span>}
            </Property>
            <Property label="Classificação">{ticket.classificacao || <span className="text-slate-400">—</span>}</Property>
            <Property label="Aberto em">{formatDateTime(ticket.createdAt)}</Property>
          </dl>

          <section>
            <SectionTitle>Descrição</SectionTitle>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{ticket.descricao}</p>
          </section>

          {ticket.anexo && (
            <section>
              <SectionTitle>Anexo</SectionTitle>
              <TicketAttachment file={ticket.anexo} />
            </section>
          )}

          <section>
            <SectionTitle>Atividade</SectionTitle>
            <TicketActivity ticket={ticket} />
          </section>
        </div>
      </div>

      <div className="border-t border-slate-200 bg-white px-6 py-4">
        {archived ? (
          <p className="text-sm text-slate-500">Chamado finalizado. Reabra pelo menu de ações para comentar ou editar.</p>
        ) : (
          <form onSubmit={sendComment} className="flex items-end gap-2">
            <label htmlFor="novo-comentario" className="sr-only">
              Comentário
            </label>
            <Textarea
              id="novo-comentario"
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) sendComment()
              }}
              placeholder="Escreva um comentário..."
              title="Ctrl + Enter envia"
              className="min-h-[44px] resize-none"
            />
            <Button type="submit" size="icon" disabled={!message.trim()} aria-label="Enviar comentário">
              <PiPaperPlaneRightBold aria-hidden="true" />
            </Button>
          </form>
        )}
      </div>

      <EditTicketDialog ticket={ticket} open={editing} onOpenChange={setEditing} />

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir este chamado?</AlertDialogTitle>
            <AlertDialogDescription>
              O chamado {ticket.protocolo}, com comentários e histórico, será apagado. Não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                remove()
              }}
              disabled={deleteTicket.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteTicket.isPending ? "Excluindo..." : "Excluir chamado"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
