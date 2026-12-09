import type { LookupItem, LookupKind } from "@/services/lookups"

export type LookupField = {
  name: string
  label: string
  placeholder: string
}

type LookupConfig = {
  /** "Solicitantes" */
  plural: string
  /** "solicitante" */
  singular: string
  /** "Novo solicitante" */
  newLabel: string
  /** Parâmetro da tela de chamados que filtra por este cadastro */
  ticketParam: string
  fields: LookupField[]
  emptyText: string
}

export const LOOKUP_KINDS: LookupKind[] = ["requesters", "categories", "equipments"]

export const LOOKUPS: Record<LookupKind, LookupConfig> = {
  requesters: {
    plural: "Solicitantes",
    singular: "solicitante",
    newLabel: "Novo solicitante",
    ticketParam: "solicitante",
    emptyText: "Nenhum solicitante cadastrado.",
    fields: [
      { name: "nome", label: "Nome", placeholder: "Nome completo" },
      { name: "cargo", label: "Cargo", placeholder: "Ex.: Recepcionista" },
      { name: "unidade", label: "Unidade", placeholder: "Ex.: Unidade Centro" },
      { name: "setor", label: "Setor", placeholder: "Ex.: Atendimento" },
    ],
  },
  categories: {
    plural: "Categorias",
    singular: "categoria",
    newLabel: "Nova categoria",
    ticketParam: "categoria",
    emptyText: "Nenhuma categoria cadastrada.",
    fields: [{ name: "descricao", label: "Descrição", placeholder: "Ex.: Rede e internet" }],
  },
  equipments: {
    plural: "Equipamentos",
    singular: "equipamento",
    newLabel: "Novo equipamento",
    ticketParam: "equipamento",
    emptyText: "Nenhum equipamento cadastrado.",
    fields: [
      { name: "nome", label: "Nome", placeholder: "Ex.: PC Recepção 02" },
      { name: "marcaModelo", label: "Marca e modelo", placeholder: "Ex.: Dell OptiPlex 3080" },
      { name: "unidade", label: "Unidade", placeholder: "Ex.: Unidade Centro" },
      { name: "setor", label: "Setor", placeholder: "Ex.: Recepção" },
    ],
  },
}

/** Nome principal do item: nome do solicitante/equipamento ou descrição da categoria */
export const lookupName = (item: LookupItem): string => ("descricao" in item ? item.descricao : item.nome)

/** Linha de apoio: "Cargo · Setor" ou "Marca e modelo" */
export const lookupDetail = (item: LookupItem): string => {
  if ("descricao" in item) return ""
  if ("marcaModelo" in item) return `${item.marcaModelo} · ${item.unidade}`
  return `${item.cargo} · ${item.setor}`
}

/** Valores iniciais do formulário a partir de um item (ou vazios) */
export const lookupDefaults = (kind: LookupKind, item?: LookupItem | null): Record<string, string> =>
  Object.fromEntries(
    LOOKUPS[kind].fields.map((field) => [field.name, item ? String((item as Record<string, unknown>)[field.name] ?? "") : ""]),
  )
