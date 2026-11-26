import { useOutletContext } from 'react-router';
import type { DashboardSummary } from '../../services/dashboard';

export interface DashboardContext {
  summary: DashboardSummary | undefined;
  /** Abre o chamado no mesmo modal do quadro */
  openTicket: (id: string) => void;
  /** "?periodo=..." para links entre abas manterem o período */
  periodSearch: string;
}

export const useDashboard = () => useOutletContext<DashboardContext>();
