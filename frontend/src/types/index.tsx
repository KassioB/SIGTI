export type CommentT = {
  id: string
  user: string
  message: string
  date: string
}

export type HistoryItem = {
  from: string
  to: string
  user: string
  date: string
}

export type SlaState = "overdue" | "due_soon" | "on_track" | "paused"

/** Prazo calculado pelo backend (mesma regra do painel). Nulo em chamados finalizados. */
export type TicketSla = {
  state: SlaState
  /** Negativo quando já passou do prazo */
  remainingHours: number
  targetHours: number
}

export type TicketStatus = "backlog" | "pending" | "todo" | "finalizado"

// type ticket
export type TaskT = {
  id: string
  createdAt: string
  updatedAt?: string
  protocolo: string
  solicitante: string
  departamento: string
  requesterId?: string | null
  categoryId?: string | null
  equipmentId?: string | null
  requester?: RequesterT | null
  category?: CategoryT | null
  equipment?: EquipmentT | null
  titulo: string
  descricao: string
  classificacao?: string | null
  prioridade: string
  status: string
  isArchived: boolean
  anexo?: string | null
  comments?: CommentT[]
  history?: HistoryItem[]
  sla?: TicketSla | null
}

/** Campos editáveis de um chamado (PATCH /tickets/:id) */
export type TicketEdit = Partial<{
  titulo: string
  descricao: string
  classificacao: string
  prioridade: string
  requesterId: string
  categoryId: string | null
  equipmentId: string | null
}>

type LookupBase = {
  id: string
  ativo?: boolean
  createdAt?: string
  _count?: { tickets: number }
}

export type RequesterT = LookupBase & {
  nome: string
  cargo: string
  unidade: string
  setor: string
}

export type CategoryT = LookupBase & {
  descricao: string
}

export type EquipmentT = LookupBase & {
  nome: string
  marcaModelo: string
  unidade: string
  setor: string
}

export type UserT = {
  id: string
  username: string
  nome: string
  email?: string | null
  departamento?: string | null
  cargo?: string | null
  setor: 'ADMIN' | 'GESTAO'
  ativo: boolean
  password?: string
  /** A conta logada não pode alterar esta (contas originais, na demonstração) */
  protegido?: boolean
}
