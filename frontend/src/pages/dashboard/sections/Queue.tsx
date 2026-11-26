import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  HiOutlineInboxStack,
  HiOutlineExclamationTriangle,
  HiOutlineClock,
  HiOutlineChatBubbleLeftRight,
  HiOutlineHandRaised,
  HiOutlineMagnifyingGlass,
  HiOutlineArrowDownTray,
} from 'react-icons/hi2';

import type { OpenState, Priority, QueueTicket, SlaState } from '../../../services/dashboard';
import { useDashboard } from '../context';
import { downloadCsv } from '../csv';
import { formatDateTime } from '../format';
import { AGING_RAMP } from '../palette';
import { Panel } from '../components/Panel';
import { StatTile } from '../components/StatTile';
import { StatusBreakdown } from '../components/StatusBreakdown';
import { PriorityTable } from '../components/PriorityTable';
import { ColumnChart } from '../components/ColumnChart';
import { QueueTable, type QueueSort, type QueueSortKey } from '../components/QueueTable';
import { SectionSkeleton } from '../components/SectionSkeleton';

// Filtros ficam na URL: dá para chegar aqui já filtrado (ex.: ?situacao=atrasados) e compartilhar o link
const SITUATIONS = {
  atrasados: { label: 'Fora do prazo', test: (t: QueueTicket) => t.slaState === 'overdue' },
  vencem: { label: 'Vencem em breve', test: (t: QueueTicket) => t.slaState === 'due_soon' },
  aguardando: { label: 'Aguardando cliente', test: (t: QueueTicket) => t.state === 'waiting' },
  'sem-atendimento': { label: 'Sem atendimento', test: (t: QueueTicket) => t.state === 'backlog' },
};
type Situation = keyof typeof SITUATIONS;

const PRIORITIES: Priority[] = ['Crítica', 'Alta', 'Média', 'Baixa'];
const PRIORITY_RANK: Record<Priority, number> = { 'Crítica': 0, 'Alta': 1, 'Média': 2, 'Baixa': 3 };

const STAGES: { value: OpenState; label: string }[] = [
  { value: 'backlog', label: 'Para Fazer' },
  { value: 'in_progress', label: 'Em Andamento' },
  { value: 'waiting', label: 'Aguardando Cliente' },
];

const SLA_LABELS: Record<SlaState, string> = {
  overdue: 'Fora do prazo',
  due_soon: 'Vence em breve',
  on_track: 'No prazo',
  paused: 'Pausado (aguarda cliente)',
};

/** Direção inicial ao escolher uma coluna: prazo mais apertado, mais antigo e mais urgente primeiro */
const DEFAULT_DIR: Record<QueueSortKey, QueueSort['dir']> = { sla: 'asc', age: 'desc', priority: 'asc' };

const selectClass =
  'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10';

export default function Queue() {
  const { summary, openTicket } = useDashboard();
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = useState<QueueSort>({ key: 'sla', dir: 'asc' });

  const situationParam = params.get('situacao');
  const situation = situationParam && situationParam in SITUATIONS ? (situationParam as Situation) : null;
  const priority = params.get('prioridade') ?? '';
  const stage = params.get('etapa') ?? '';
  const search = params.get('busca') ?? '';

  const setFilter = (key: string, value: string | null) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const key of ['situacao', 'prioridade', 'etapa', 'busca']) next.delete(key);
        return next;
      },
      { replace: true },
    );
  };

  const queue = useMemo(() => summary?.snapshot.queue ?? [], [summary]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const urgency = new Map(queue.map((t, i) => [t.id, i])); // a API já entrega do mais urgente ao menos urgente
    const compare: Record<QueueSortKey, (a: QueueTicket, b: QueueTicket) => number> = {
      sla: (a, b) => urgency.get(a.id)! - urgency.get(b.id)!,
      age: (a, b) => a.ageHours - b.ageHours,
      priority: (a, b) => PRIORITY_RANK[a.prioridade] - PRIORITY_RANK[b.prioridade] || urgency.get(a.id)! - urgency.get(b.id)!,
    };
    const factor = sort.dir === 'asc' ? 1 : -1;

    return queue
      .filter(
        (t) =>
          (!situation || SITUATIONS[situation].test(t)) &&
          (!priority || t.prioridade === priority) &&
          (!stage || t.state === stage) &&
          (!term || [t.titulo, t.protocolo, t.solicitante, t.categoria ?? ''].some((v) => v.toLowerCase().includes(term))),
      )
      .sort((a, b) => compare[sort.key](a, b) * factor);
  }, [queue, situation, priority, stage, search, sort]);

  if (!summary) return <SectionSkeleton />;
  const { snapshot } = summary;

  const handleSort = (key: QueueSortKey) =>
    setSort((current) =>
      current.key === key ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: DEFAULT_DIR[key] },
    );

  const toggleSituation = (value: Situation | null) => setFilter('situacao', value === situation ? null : value);
  const hasFilters = !!(situation || priority || stage || search);

  const exportCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `fila-de-chamados-${today}.csv`,
      ['Protocolo', 'Título', 'Solicitante', 'Prioridade', 'Categoria', 'Etapa', 'Aberto em', 'Aberto há (h)', 'Prazo restante (h)', 'Situação do prazo'],
      visible.map((t) => [
        t.protocolo,
        t.titulo,
        t.solicitante,
        t.prioridade,
        t.categoria ?? '',
        t.status,
        formatDateTime(t.createdAt),
        t.ageHours,
        t.slaRemainingHours,
        SLA_LABELS[t.slaState],
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatTile
          label="Em aberto"
          value={snapshot.open}
          icon={<HiOutlineInboxStack />}
          hint="Mostrar todos"
          onClick={() => setFilter('situacao', null)}
          active={!situation}
        />
        <StatTile
          label="Fora do prazo"
          value={snapshot.overdue}
          icon={<HiOutlineExclamationTriangle />}
          alert={snapshot.overdue > 0}
          hint="Passaram do prazo"
          onClick={() => toggleSituation('atrasados')}
          active={situation === 'atrasados'}
        />
        <StatTile
          label="Vencem em breve"
          value={snapshot.dueSoon}
          icon={<HiOutlineClock />}
          hint="Menos de 25% do prazo"
          onClick={() => toggleSituation('vencem')}
          active={situation === 'vencem'}
        />
        <StatTile
          label="Aguardando cliente"
          value={snapshot.waitingCustomer}
          icon={<HiOutlineChatBubbleLeftRight />}
          hint="Prazo pausado"
          onClick={() => toggleSituation('aguardando')}
          active={situation === 'aguardando'}
        />
        <StatTile
          label="Sem atendimento"
          value={snapshot.unanswered}
          icon={<HiOutlineHandRaised />}
          hint="Ainda em Para Fazer"
          onClick={() => toggleSituation('sem-atendimento')}
          active={situation === 'sem-atendimento'}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Etapa do atendimento" subtitle="Onde estão os chamados abertos no quadro">
          <StatusBreakdown byStatus={snapshot.byStatus} />
        </Panel>
        <Panel title="Por prioridade" subtitle="Prazo de resolução e situação atual">
          <PriorityTable byPriority={snapshot.byPriority} />
        </Panel>
        <Panel title="Idade dos abertos" subtitle="Tempo desde a abertura">
          <ColumnChart
            items={snapshot.aging.map((a) => ({ label: a.label, value: a.count }))}
            colors={AGING_RAMP}
            ariaLabel="Chamados abertos por tempo desde a abertura"
            emptyText="Nenhum chamado em aberto."
          />
        </Panel>
      </div>

      <Panel title="Chamados em aberto" subtitle="Clique em um chamado para ver os detalhes, comentar ou arquivar">
        <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Buscar</span>
            <HiOutlineMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setFilter('busca', event.target.value)}
              placeholder="Buscar por título, protocolo, solicitante ou categoria"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-800 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <select aria-label="Filtrar por prioridade" value={priority} onChange={(e) => setFilter('prioridade', e.target.value)} className={selectClass}>
              <option value="">Todas as prioridades</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select aria-label="Filtrar por etapa" value={stage} onChange={(e) => setFilter('etapa', e.target.value)} className={selectClass}>
              <option value="">Todas as etapas</option>
              {STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={exportCsv}
              disabled={visible.length === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <HiOutlineArrowDownTray aria-hidden="true" />
              Exportar CSV
            </button>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span>
            {visible.length} de {queue.length} chamados
            {situation ? ` · ${SITUATIONS[situation].label}` : ''}
          </span>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="font-semibold text-primary hover:text-primary-dark">
              Limpar filtros
            </button>
          )}
        </div>

        <QueueTable tickets={visible} sort={sort} onSort={handleSort} onOpen={openTicket} />
      </Panel>
    </div>
  );
}
