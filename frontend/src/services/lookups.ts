import api from "./api"
import type { CategoryT, EquipmentT, RequesterT } from "../types"

/** Os três cadastros de apoio dos chamados, com o caminho da API como chave */
export type LookupKind = "requesters" | "categories" | "equipments"

export type LookupItemMap = {
  requesters: RequesterT
  categories: CategoryT
  equipments: EquipmentT
}

export type LookupItem = LookupItemMap[LookupKind]

export const lookupsService = {
  /** Por padrão só os ativos; com `todos`, também os inativos (tela de cadastros) */
  list: async <K extends LookupKind>(kind: K, todos = false): Promise<LookupItemMap[K][]> => {
    const { data } = await api.get(`/${kind}`, { params: todos ? { todos: true } : undefined })
    return data
  },

  create: async <K extends LookupKind>(kind: K, values: Record<string, string>): Promise<LookupItemMap[K]> => {
    const { data } = await api.post(`/${kind}`, values)
    return data
  },

  update: async <K extends LookupKind>(
    kind: K,
    id: string,
    values: Record<string, string | boolean>,
  ): Promise<LookupItemMap[K]> => {
    const { data } = await api.put(`/${kind}/${id}`, values)
    return data
  },
}
