import { useSearchParams } from "react-router"
import { priorityMeta, slaUrgency } from "@/lib/ticket-meta"
import type { TaskT } from "@/types"

/** Chamados sem categoria, no filtro de categoria */
export const NO_CATEGORY = "nenhuma"

export const SORTS = [
  { value: "prioridade", label: "Prioridade e atraso" },
  { value: "prazo", label: "Prazo mais próximo" },
  { value: "recentes", label: "Mais recentes" },
  { value: "antigos", label: "Mais antigos" },
] as const

export type SortKey = (typeof SORTS)[number]["value"]

const LIST_KEYS = ["prioridade", "status", "categoria"] as const
const SINGLE_KEYS = ["solicitante", "equipamento"] as const

export type TicketFilters = {
  q: string
  prioridade: string[]
  status: string[]
  categoria: string[]
  solicitante: string | null
  equipamento: string | null
}

/** Filtros, aba, visão, ordem e página da tela de chamados, guardados na URL */
export function useTicketFilters() {
  const [params, setParams] = useSearchParams()
  const list = (key: string) => params.get(key)?.split(",").filter(Boolean) ?? []

  const filters: TicketFilters = {
    q: params.get("q") ?? "",
    prioridade: list("prioridade"),
    status: list("status"),
    categoria: list("categoria"),
    solicitante: params.get("solicitante"),
    equipamento: params.get("equipamento"),
  }

  /** Muda parâmetros da URL; filtros novos sempre voltam para a primeira página */
  const update = (changes: Record<string, string | string[] | null>) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          const text = Array.isArray(value) ? value.join(",") : value
          if (text) next.set(key, text)
          else next.delete(key)
        }
        if (!("pagina" in changes)) next.delete("pagina")
        return next
      },
      { replace: true },
    )

  const activeCount =
    LIST_KEYS.reduce((n, key) => n + (filters[key].length > 0 ? 1 : 0), 0) +
    SINGLE_KEYS.reduce((n, key) => n + (filters[key] ? 1 : 0), 0)

  const clear = () => update(Object.fromEntries([...LIST_KEYS, ...SINGLE_KEYS, "q"].map((key) => [key, null])))

  return { params, filters, update, clear, activeCount }
}

export function applyFilters(tickets: TaskT[], filters: TicketFilters, { ignoreStatus = false } = {}) {
  const q = filters.q.trim().toLowerCase()
  return tickets.filter((t) => {
    if (filters.prioridade.length && !filters.prioridade.includes(t.prioridade)) return false
    if (!ignoreStatus && filters.status.length && !filters.status.includes(t.status)) return false
    if (filters.categoria.length && !filters.categoria.includes(t.categoryId ?? NO_CATEGORY)) return false
    if (filters.solicitante && t.requesterId !== filters.solicitante) return false
    if (filters.equipamento && t.equipmentId !== filters.equipamento) return false
    if (q) {
      const haystack = [t.titulo, t.protocolo, t.solicitante, t.departamento, t.category?.descricao, t.equipment?.nome]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}

const time = (iso: string | undefined) => (iso ? new Date(iso).getTime() : 0)

export function sortTickets(tickets: TaskT[], sort: SortKey) {
  const sorted = [...tickets]
  switch (sort) {
    case "prazo":
      return sorted.sort((a, b) => slaUrgency(a) - slaUrgency(b) || time(a.createdAt) - time(b.createdAt))
    case "prioridade":
      // Nível primeiro (Crítica no topo); dentro do nível, o mais atrasado e depois o que vence antes
      return sorted.sort(
        (a, b) =>
          priorityMeta(b.prioridade).rank - priorityMeta(a.prioridade).rank ||
          slaUrgency(a) - slaUrgency(b) ||
          time(a.createdAt) - time(b.createdAt),
      )
    case "antigos":
      return sorted.sort((a, b) => time(a.createdAt) - time(b.createdAt))
    default:
      return sorted.sort((a, b) => time(b.createdAt) - time(a.createdAt))
  }
}

/** Conta quantos chamados têm cada valor, para mostrar ao lado das opções dos filtros */
export function countBy(tickets: TaskT[], key: (t: TaskT) => string) {
  const counts = new Map<string, number>()
  for (const t of tickets) counts.set(key(t), (counts.get(key(t)) ?? 0) + 1)
  return counts
}
