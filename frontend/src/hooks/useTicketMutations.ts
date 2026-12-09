import { useMutation, useQueryClient } from "@tanstack/react-query"

import { ticketsService } from "../services/tickets"
import type { CommentT, HistoryItem, TaskT, TicketEdit } from "../types"

const OPEN_TICKETS = ["tickets", false] as const

export const useTicketMutations = () => {
  const queryClient = useQueryClient()

  // Lista de chamados, chamado aberto no painel lateral e indicadores do painel
  const refresh = (id?: string) => {
    queryClient.invalidateQueries({ queryKey: ["tickets"] })
    queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] })
    if (id) queryClient.invalidateQueries({ queryKey: ["ticket", id] })
  }

  /** Aplica a mudança na lista e no chamado aberto antes da resposta; desfaz se der erro */
  const optimistic = async (id: string, patch: (ticket: TaskT) => TaskT) => {
    await queryClient.cancelQueries({ queryKey: OPEN_TICKETS })
    await queryClient.cancelQueries({ queryKey: ["ticket", id] })
    const previousList = queryClient.getQueryData<TaskT[]>(OPEN_TICKETS)
    const previousTicket = queryClient.getQueryData<TaskT>(["ticket", id])
    if (previousList) {
      queryClient.setQueryData<TaskT[]>(OPEN_TICKETS, previousList.map((t) => (t.id === id ? patch(t) : t)))
    }
    if (previousTicket) queryClient.setQueryData<TaskT>(["ticket", id], patch(previousTicket))
    return { previousList, previousTicket }
  }

  const rollback = (id: string, context?: { previousList?: TaskT[]; previousTicket?: TaskT }) => {
    if (context?.previousList) queryClient.setQueryData(OPEN_TICKETS, context.previousList)
    if (context?.previousTicket) queryClient.setQueryData(["ticket", id], context.previousTicket)
  }

  const createTicket = useMutation({
    mutationFn: ticketsService.newTicket,
    onSuccess: () => refresh(),
  })

  const updateStatus = useMutation({
    mutationFn: ({ cardId, targetColumnId, history }: { cardId: string; targetColumnId: string; history: HistoryItem }) =>
      ticketsService.updateStatusTicket(cardId, targetColumnId, history),
    onMutate: ({ cardId, targetColumnId, history }) =>
      optimistic(cardId, (t) => ({ ...t, status: targetColumnId, history: [...(t.history ?? []), history] })),
    onError: (_err, { cardId }, context) => rollback(cardId, context),
    onSettled: (_data, _err, { cardId }) => refresh(cardId),
  })

  const updateTicket = useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: TicketEdit }) => ticketsService.updateTicket(id, changes),
    onMutate: ({ id, changes }) =>
      optimistic(id, (t) => ({
        ...t,
        ...(changes.titulo !== undefined && { titulo: changes.titulo }),
        ...(changes.descricao !== undefined && { descricao: changes.descricao }),
        ...(changes.classificacao !== undefined && { classificacao: changes.classificacao }),
        ...(changes.prioridade !== undefined && { prioridade: changes.prioridade }),
      })),
    onError: (_err, { id }, context) => rollback(id, context),
    onSuccess: (ticket) => queryClient.setQueryData(["ticket", ticket.id], ticket),
    onSettled: (_data, _err, { id }) => refresh(id),
  })

  const addComment = useMutation({
    mutationFn: ({ ticketId, comment }: { ticketId: string; comment: CommentT }) =>
      ticketsService.addComment(ticketId, comment),
    onMutate: ({ ticketId, comment }) =>
      optimistic(ticketId, (t) => ({ ...t, comments: [...(t.comments ?? []), comment] })),
    onError: (_err, { ticketId }, context) => rollback(ticketId, context),
    onSettled: (_data, _err, { ticketId }) => refresh(ticketId),
  })

  const archiveTicket = useMutation({
    mutationFn: ({ id, history }: { id: string; history: HistoryItem }) => ticketsService.updateArchiveTicket(id, history),
    onSuccess: (_data, { id }) => refresh(id),
  })

  const deleteTicket = useMutation({
    mutationFn: (id: string) => ticketsService.deleteTicket(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: ["ticket", id] })
      refresh()
    },
  })

  return {
    createTicket,
    updateStatus,
    updateTicket,
    addComment,
    archiveTicket,
    deleteTicket,
  }
}
