import api from './api';

type QueryParams = Record<string, string>;

export type Priority = 'Crítica' | 'Alta' | 'Média' | 'Baixa';
export type OpenState = 'backlog' | 'in_progress' | 'waiting';
/** overdue: prazo estourado · due_soon: menos de 25% restante · paused: aguardando o cliente */
export type SlaState = 'overdue' | 'due_soon' | 'on_track' | 'paused';

export interface QueueTicket {
  id: string;
  protocolo: string;
  titulo: string;
  solicitante: string;
  prioridade: Priority;
  state: OpenState;
  status: string;
  categoria: string | null;
  createdAt: string;
  ageHours: number;
  /** Negativo quando o prazo já estourou */
  slaRemainingHours: number;
  slaState: SlaState;
}

export interface Snapshot {
  open: number;
  overdue: number;
  dueSoon: number;
  waitingCustomer: number;
  unanswered: number;
  byStatus: { state: OpenState; label: string; count: number }[];
  byPriority: { priority: Priority; slaHours: number; open: number; overdue: number }[];
  aging: { label: string; count: number }[];
  /** Todos os chamados abertos, do prazo mais apertado ao mais folgado */
  queue: QueueTicket[];
}

interface PeriodTotals {
  created: number;
  resolved: number;
  reopened: number;
  resolutionMedianHours: number | null;
  firstResponseMedianHours: number | null;
  slaCompliance: number | null;
}

interface NamedCount {
  name: string;
  count: number;
}

export interface PeriodData {
  start: string;
  end: string;
  bucket: 'day' | 'week';
  current: PeriodTotals;
  previous: PeriodTotals;
  /** `open`: chamados em aberto ao fim de cada dia (ou semana) */
  series: { date: string; created: number; resolved: number; open: number }[];
  slaByPriority: {
    priority: Priority;
    targetHours: number;
    resolved: number;
    withinSla: number;
    compliance: number | null;
    resolutionMedianHours: number | null;
  }[];
  resolutionDistribution: { label: string; count: number }[];
  /** Chamados abertos por dia da semana (0 = domingo) e hora, no fuso do usuário */
  heatmap: number[][];
  byCategory: (NamedCount & { resolved: number; resolutionMedianHours: number | null; slaCompliance: number | null })[];
  byClassification: NamedCount[];
  topEquipment: NamedCount[];
  byUnit: NamedCount[];
  topRequesters: NamedCount[];
}

export interface TeamMember {
  username: string;
  nome: string;
  firstResponses: number;
  resolved: number;
  firstResponseMedianHours: number | null;
  resolutionMedianHours: number | null;
  moves: number;
  comments: number;
}

export interface DashboardSummary {
  snapshot: Snapshot;
  period: PeriodData;
  team: TeamMember[];
}

export const dashboardService = {
  getSummary: (params: QueryParams = {}) =>
    api.get<DashboardSummary>('/dashboard/summary', {
      params: { ...params, tz: String(new Date().getTimezoneOffset()) },
    }),
};
