import api from './api';

type QueryParams = Record<string, string>;

export type Priority = 'Crítica' | 'Alta' | 'Média' | 'Baixa';
export type OpenState = 'backlog' | 'in_progress' | 'waiting';

export interface AttentionTicket {
  id: string;
  protocolo: string;
  titulo: string;
  solicitante: string;
  prioridade: Priority;
  status: string;
  /** Negativo quando o prazo já estourou */
  slaRemainingHours: number;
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
  attention: AttentionTicket[];
}

interface PeriodTotals {
  created: number;
  resolved: number;
  reopened: number;
  resolutionMedianHours: number | null;
  firstResponseMedianHours: number | null;
  slaCompliance: number | null;
}

export interface PeriodData {
  start: string;
  end: string;
  bucket: 'day' | 'week';
  current: PeriodTotals;
  previous: PeriodTotals;
  series: { date: string; created: number; resolved: number }[];
  byCategory: { name: string; count: number; resolved: number; resolutionMedianHours: number | null }[];
  topEquipment: { name: string; count: number }[];
  byUnit: { name: string; count: number }[];
}

interface DashboardSummary {
  snapshot: Snapshot;
  period: PeriodData;
}

export const dashboardService = {
  getSummary: (params: QueryParams = {}) =>
    api.get<DashboardSummary>('/dashboard/summary', {
      params: { ...params, tz: String(new Date().getTimezoneOffset()) },
    }),
};
