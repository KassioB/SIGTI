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

// type ticket
export type TaskT = { 
  id: string
  createdAt: string
  protocolo: string
  solicitante: string
  departamento: string
  category?: CategoryT
  equipment?: EquipmentT
  titulo: string
  descricao: string
  classificacao?: string
  prioridade: string
  status: string
  isArchived: boolean
  anexo?: string
  comments?: CommentT[]
  history?: HistoryItem[]
}

export type RequesterT = {
  id: string
  nome: string
  setor: string
}

export type CategoryT = {
  id: string
  descricao: string
}

export type EquipmentT = {
  id: string
  nome: string
  marcaModelo: string
}

export type UserT = {
  id: string
  username: string
  nome: string
  email?: string
  departamento?: string
  cargo?: string
  setor: 'ADMIN' | 'GESTAO'
  ativo: boolean
  password?: string
  /** A conta logada não pode alterar esta (contas originais, na demonstração) */
  protegido?: boolean
}

type Column = {
    name: string;
    items: TaskT[];
}

export type Columns = {
    [key: string]: Column
}