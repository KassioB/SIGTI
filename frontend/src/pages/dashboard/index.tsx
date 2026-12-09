import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { PiChartLineUpBold, PiGaugeBold, PiListChecksBold, PiTrayArrowDownBold, PiUsersThreeBold } from 'react-icons/pi';

import { dashboardService } from '../../services/dashboard';
import { DateRangePicker } from '../../components/DateRangePicker';
import { TicketSheet } from '../../components/tickets/TicketSheet';
import { usePeriodParams } from './usePeriodParams';
import type { DashboardContext } from './context';
import { formatDayMonth } from './format';

const TABS = [
  { to: '/dashboard', label: 'Visão geral', icon: <PiGaugeBold />, end: true },
  { to: '/dashboard/fila', label: 'Fila atual', icon: <PiListChecksBold />, end: false },
  { to: '/dashboard/desempenho', label: 'Desempenho', icon: <PiChartLineUpBold />, end: false },
  { to: '/dashboard/demanda', label: 'Demanda', icon: <PiTrayArrowDownBold />, end: false },
  { to: '/dashboard/equipe', label: 'Equipe', icon: <PiUsersThreeBold />, end: false },
];

const Dashboard = () => {
  const { pathname } = useLocation();
  const { dateRange, selectedPreset, setPreset, setCustomDates, queryParams, periodSearch } = usePeriodParams();
  const [openTicketId, setOpenTicketId] = useState<string | null>(null);

  const { data, isError, dataUpdatedAt } = useQuery({
    queryKey: ['dashboard-summary', queryParams],
    queryFn: () => dashboardService.getSummary(queryParams).then((res) => res.data),
    refetchInterval: 30000,
    placeholderData: (previous) => previous,
  });


  // A fila mostra a situação de agora, então o período não se aplica a ela
  const onQueueTab = pathname.startsWith('/dashboard/fila');
  const period = data?.period;
  const context: DashboardContext = { summary: data, openTicket: setOpenTicketId, periodSearch };

  return (
    <div className="min-h-full">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Painel</h1>
              <p className="mt-1 text-sm text-slate-500">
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
                  <span className="size-2 rounded-full bg-success" aria-hidden="true" />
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

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {isError && !data && (
          <div className="mb-6 rounded-2xl border border-critical/20 bg-critical-soft p-4 text-sm text-critical-foreground">
            Não foi possível carregar os indicadores. Verifique se o servidor está no ar.
          </div>
        )}
        <Outlet context={context} />
      </main>

      <TicketSheet ticketId={openTicketId} onClose={() => setOpenTicketId(null)} />
    </div>
  );
};

export default Dashboard;
