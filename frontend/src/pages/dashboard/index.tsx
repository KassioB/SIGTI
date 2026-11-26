import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  HiOutlineSquares2X2,
  HiOutlineQueueList,
  HiOutlineChartBar,
  HiOutlineInboxArrowDown,
  HiOutlineUserGroup,
} from 'react-icons/hi2';

import { dashboardService } from '../../services/dashboard';
import { ticketsService } from '../../services/tickets';
import { DateRangePicker } from '../../components/DateRangePicker';
import TaskModal from '../../components/TaksModal';
import { usePeriodParams } from './usePeriodParams';
import type { DashboardContext } from './context';
import { formatDayMonth } from './format';

const TABS = [
  { to: '/dashboard', label: 'Visão geral', icon: <HiOutlineSquares2X2 />, end: true },
  { to: '/dashboard/fila', label: 'Fila atual', icon: <HiOutlineQueueList />, end: false },
  { to: '/dashboard/desempenho', label: 'Desempenho', icon: <HiOutlineChartBar />, end: false },
  { to: '/dashboard/demanda', label: 'Demanda', icon: <HiOutlineInboxArrowDown />, end: false },
  { to: '/dashboard/equipe', label: 'Equipe', icon: <HiOutlineUserGroup />, end: false },
];

const Dashboard = () => {
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const { dateRange, selectedPreset, setPreset, setCustomDates, queryParams, periodSearch } = usePeriodParams();
  const [openTicketId, setOpenTicketId] = useState<string | null>(null);

  const { data, isError, dataUpdatedAt } = useQuery({
    queryKey: ['dashboard-summary', queryParams],
    queryFn: () => dashboardService.getSummary(queryParams).then((res) => res.data),
    refetchInterval: 30000,
    placeholderData: (previous) => previous,
  });

  // Mesma chave do quadro: reaproveita o cache e só busca quando algum chamado é aberto
  const { data: tickets } = useQuery({
    queryKey: ['tickets', false],
    queryFn: () => ticketsService.getTickets(false),
    enabled: openTicketId !== null,
  });
  const openTask = tickets?.find((t) => t.id === openTicketId) ?? null;

  const closeTicket = () => {
    setOpenTicketId(null);
    // O chamado pode ter sido arquivado, excluído ou comentado no modal
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
  };

  // A fila mostra a situação de agora, então o período não se aplica a ela
  const onQueueTab = pathname.startsWith('/dashboard/fila');
  const period = data?.period;
  const context: DashboardContext = { summary: data, openTicket: setOpenTicketId, periodSearch };

  return (
    <div className="min-h-full">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">Painel</h1>
              <p className="text-sm text-slate-500">
                {onQueueTab
                  ? 'Chamados em aberto neste momento, independentemente do período'
                  : period
                    ? `De ${formatDayMonth(period.start)} a ${formatDayMonth(period.end)}, comparado ao período anterior de mesma duração`
                    : 'Indicadores da fila de atendimento e da equipe'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {dataUpdatedAt > 0 && (
                <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  Atualizado às {new Date(dataUpdatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              {!onQueueTab && (
                <DateRangePicker
                  dateRange={dateRange}
                  selectedPreset={selectedPreset}
                  onPresetChange={setPreset}
                  onCustomDateChange={setCustomDates}
                />
              )}
            </div>
          </div>

          <nav aria-label="Seções do painel" className="-mb-px mt-5 flex gap-1 overflow-x-auto">
            {TABS.map((tab) => (
              <NavLink
                key={tab.to}
                to={{ pathname: tab.to, search: periodSearch }}
                end={tab.end}
                className={({ isActive }) =>
                  `inline-flex flex-shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-sm font-semibold transition-colors ${
                    isActive ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`
                }
              >
                <span aria-hidden="true">{tab.icon}</span>
                {tab.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {isError && !data && (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            Não foi possível carregar os indicadores. Verifique se o servidor está no ar.
          </div>
        )}
        <Outlet context={context} />
      </main>

      <TaskModal isOpen={openTask !== null} task={openTask} onClose={closeTicket} />
    </div>
  );
};

export default Dashboard;
