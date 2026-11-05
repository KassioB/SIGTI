import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  HiOutlineInboxStack,
  HiOutlineExclamationTriangle,
  HiOutlineClock,
  HiOutlineChatBubbleLeftRight,
  HiOutlinePlusCircle,
  HiOutlineCheckCircle,
  HiOutlineBolt,
  HiOutlineShieldCheck,
} from 'react-icons/hi2';

import { dashboardService } from '../../services/dashboard';
import { useDateRange } from '../../hooks/useDateRange';
import { DateRangePicker } from '../../components/DateRangePicker';
import { SkeletonKpiCard, SkeletonChart } from '../../components/Skeleton';

import { computeDelta, formatDayMonth, formatDuration } from './format';
import { Panel } from './components/Panel';
import { StatTile } from './components/StatTile';
import { AttentionList } from './components/AttentionList';
import { PriorityTable } from './components/PriorityTable';
import { StatusBreakdown } from './components/StatusBreakdown';
import { AgingChart } from './components/AgingChart';
import { TrendChart } from './components/TrendChart';
import { RankedBars } from './components/RankedBars';

function SectionHeading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="font-display text-lg font-bold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
      {children}
    </div>
  );
}

const Dashboard = () => {
  const { dateRange, selectedPreset, setPreset, setCustomDates, queryParams } = useDateRange('30days');

  const { data, isLoading, isError, dataUpdatedAt } = useQuery({
    queryKey: ['dashboard-summary', queryParams],
    queryFn: () => dashboardService.getSummary(queryParams).then((res) => res.data),
    refetchInterval: 30000,
    placeholderData: (previous) => previous,
  });

  const snapshot = data?.snapshot;
  const period = data?.period;
  const cur = period?.current;
  const prev = period?.previous;

  return (
    <div className="min-h-full">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">Painel</h1>
          <p className="text-sm text-slate-500">Situação da fila de atendimento e desempenho da equipe</p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
        {isError && !data && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            Não foi possível carregar os indicadores. Verifique se o servidor está no ar.
          </div>
        )}

        {/* ── Agora ─────────────────────────────────────────── */}
        <section>
          <SectionHeading title="Agora" description="Chamados em aberto neste momento, independentemente do período">
            {dataUpdatedAt > 0 && (
              <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                Atualizado às {new Date(dataUpdatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </SectionHeading>

          {isLoading || !snapshot ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => <SkeletonKpiCard key={i} />)}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatTile
                  label="Em aberto"
                  value={snapshot.open}
                  icon={<HiOutlineInboxStack />}
                  hint={`${snapshot.unanswered} ainda sem atendimento`}
                />
                <StatTile
                  label="Fora do prazo"
                  value={snapshot.overdue}
                  icon={<HiOutlineExclamationTriangle />}
                  alert={snapshot.overdue > 0}
                  hint="Passaram do prazo da prioridade"
                />
                <StatTile
                  label="Vencem em breve"
                  value={snapshot.dueSoon}
                  icon={<HiOutlineClock />}
                  hint="Menos de 25% do prazo restante"
                />
                <StatTile
                  label="Aguardando cliente"
                  value={snapshot.waitingCustomer}
                  icon={<HiOutlineChatBubbleLeftRight />}
                  hint="Prazo pausado até o retorno"
                />
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Panel
                  title="Precisam de atenção"
                  subtitle="Chamados em atendimento ordenados pelo prazo mais apertado"
                  className="lg:col-span-2"
                >
                  <AttentionList tickets={snapshot.attention} />
                </Panel>
                <Panel title="Por prioridade" subtitle="Prazo de resolução e situação atual">
                  <PriorityTable byPriority={snapshot.byPriority} />
                </Panel>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Panel title="Etapa do atendimento" subtitle="Onde estão os chamados abertos no quadro">
                  <StatusBreakdown byStatus={snapshot.byStatus} />
                </Panel>
                <Panel title="Idade dos chamados abertos" subtitle="Tempo desde a abertura">
                  <AgingChart aging={snapshot.aging} />
                </Panel>
              </div>
            </div>
          )}
        </section>

        {/* ── No período ────────────────────────────────────── */}
        <section>
          <SectionHeading
            title="No período"
            description={
              period
                ? `De ${formatDayMonth(period.start)} a ${formatDayMonth(period.end)}, comparado ao período anterior de mesma duração`
                : 'Desempenho no intervalo selecionado'
            }
          >
            <DateRangePicker
              dateRange={dateRange}
              selectedPreset={selectedPreset}
              onPresetChange={setPreset}
              onCustomDateChange={setCustomDates}
            />
          </SectionHeading>

          {isLoading || !period || !cur || !prev ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {Array.from({ length: 4 }, (_, i) => <SkeletonKpiCard key={i} />)}
              </div>
              <SkeletonChart />
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatTile
                  label="Abertos"
                  value={cur.created}
                  icon={<HiOutlinePlusCircle />}
                  delta={computeDelta(cur.created, prev.created, 'none')}
                />
                <StatTile
                  label="Finalizados"
                  value={cur.resolved}
                  icon={<HiOutlineCheckCircle />}
                  delta={computeDelta(cur.resolved, prev.resolved, 'up')}
                  hint={
                    cur.reopened > 0
                      ? `${cur.reopened} reaberto${cur.reopened > 1 ? 's' : ''} no período`
                      : `Saldo da fila: ${cur.created - cur.resolved > 0 ? '+' : ''}${cur.created - cur.resolved}`
                  }
                />
                <StatTile
                  label="Tempo de resolução"
                  value={formatDuration(cur.resolutionMedianHours)}
                  icon={<HiOutlineBolt />}
                  delta={computeDelta(cur.resolutionMedianHours, prev.resolutionMedianHours, 'down')}
                  hint={`Mediana · 1ª resposta em ${formatDuration(cur.firstResponseMedianHours)}`}
                />
                <StatTile
                  label="Dentro do prazo"
                  value={cur.slaCompliance === null ? '—' : `${cur.slaCompliance}%`}
                  icon={<HiOutlineShieldCheck />}
                  delta={computeDelta(cur.slaCompliance, prev.slaCompliance, 'up', 'points')}
                  hint="Dos chamados finalizados no período"
                />
              </div>

              <Panel title="Abertos × finalizados" subtitle="Quando a linha de abertos fica acima, a fila está crescendo">
                <TrendChart series={period.series} bucket={period.bucket} />
              </Panel>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Panel title="Categorias" subtitle="Chamados abertos no período e tempo mediano de resolução">
                  <RankedBars
                    emptyText="Nenhum chamado no período."
                    items={period.byCategory.map((c) => ({
                      name: c.name,
                      value: c.count,
                      detail:
                        c.resolved > 0
                          ? `${c.resolved} finalizado${c.resolved > 1 ? 's' : ''} · mediana ${formatDuration(c.resolutionMedianHours)}`
                          : 'Nenhum finalizado ainda',
                    }))}
                  />
                </Panel>
                <Panel title="Equipamentos com mais chamados" subtitle="Candidatos a manutenção ou troca">
                  <RankedBars
                    emptyText="Nenhum equipamento vinculado no período."
                    items={period.topEquipment.map((e) => ({ name: e.name, value: e.count }))}
                  />
                </Panel>
                <Panel title="Unidades" subtitle="De onde vêm os chamados">
                  <RankedBars
                    emptyText="Nenhum solicitante com unidade no período."
                    items={period.byUnit.map((u) => ({ name: u.name, value: u.count }))}
                  />
                </Panel>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
