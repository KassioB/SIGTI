import { Link } from 'react-router';
import {
  HiOutlineInboxStack,
  HiOutlinePlusCircle,
  HiOutlineCheckCircle,
  HiOutlineShieldCheck,
  HiOutlineQueueList,
  HiOutlineChartBar,
  HiOutlineInboxArrowDown,
  HiOutlineUserGroup,
  HiArrowRight,
} from 'react-icons/hi2';

import { useDashboard } from '../context';
import { computeDelta, formatDuration } from '../format';
import { CREATED_RESOLVED_LINES } from '../palette';
import { Panel } from '../components/Panel';
import { StatTile } from '../components/StatTile';
import { LineChart } from '../components/LineChart';
import { AttentionList } from '../components/AttentionList';
import { SectionSkeleton } from '../components/SectionSkeleton';

export default function Overview() {
  const { summary, openTicket, periodSearch } = useDashboard();
  if (!summary) return <SectionSkeleton />;

  const { snapshot, period, team } = summary;
  const { current: cur, previous: prev } = period;
  const attention = snapshot.queue.filter((t) => t.slaState !== 'paused').slice(0, 6);
  const balance = cur.created - cur.resolved;

  const explore = [
    {
      to: { pathname: '/dashboard/fila', search: snapshot.overdue > 0 ? '?situacao=atrasados' : '' },
      icon: <HiOutlineQueueList />,
      title: 'Fila atual',
      question: 'O que está em aberto agora?',
      highlight: `${snapshot.overdue} fora do prazo · ${snapshot.dueSoon} vencem em breve`,
    },
    {
      to: { pathname: '/dashboard/desempenho', search: periodSearch },
      icon: <HiOutlineChartBar />,
      title: 'Desempenho',
      question: 'Estamos resolvendo rápido?',
      highlight: `Resolução mediana de ${formatDuration(cur.resolutionMedianHours)}`,
    },
    {
      to: { pathname: '/dashboard/demanda', search: periodSearch },
      icon: <HiOutlineInboxArrowDown />,
      title: 'Demanda',
      question: 'De onde e quando vêm os chamados?',
      highlight: period.byCategory[0] ? `Mais frequente: ${period.byCategory[0].name}` : 'Sem chamados no período',
    },
    {
      to: { pathname: '/dashboard/equipe', search: periodSearch },
      icon: <HiOutlineUserGroup />,
      title: 'Equipe',
      question: 'Quem está atendendo?',
      highlight: `${team.length} ${team.length === 1 ? 'pessoa ativa' : 'pessoas ativas'} no período`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Em aberto agora"
          value={snapshot.open}
          icon={<HiOutlineInboxStack />}
          hint={`${snapshot.overdue} fora do prazo · ${snapshot.unanswered} sem atendimento`}
        />
        <StatTile
          label="Abertos no período"
          value={cur.created}
          icon={<HiOutlinePlusCircle />}
          delta={computeDelta(cur.created, prev.created, 'none')}
        />
        <StatTile
          label="Finalizados no período"
          value={cur.resolved}
          icon={<HiOutlineCheckCircle />}
          delta={computeDelta(cur.resolved, prev.resolved, 'up')}
          hint={`Saldo da fila: ${balance > 0 ? '+' : ''}${balance}`}
        />
        <StatTile
          label="Dentro do prazo"
          value={cur.slaCompliance === null ? '—' : `${cur.slaCompliance}%`}
          icon={<HiOutlineShieldCheck />}
          delta={computeDelta(cur.slaCompliance, prev.slaCompliance, 'up', 'points')}
          hint="Dos finalizados no período"
        />
      </div>

      <Panel title="Abertos × finalizados" subtitle="Quando a linha de abertos fica acima, a fila está crescendo">
        <LineChart
          series={period.series}
          lines={CREATED_RESOLVED_LINES}
          bucket={period.bucket}
          ariaLabel="Chamados abertos e finalizados ao longo do período"
          emptyText="Nenhum chamado aberto ou finalizado no período."
        />
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Panel
          title="Precisam de atenção"
          subtitle="Prazos mais apertados agora; clique para abrir o chamado"
          className="lg:col-span-3"
        >
          <AttentionList tickets={attention} onOpen={openTicket} />
          {snapshot.open > attention.length && (
            <Link
              to="/dashboard/fila"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark"
            >
              Ver os {snapshot.open} chamados em aberto
              <HiArrowRight aria-hidden="true" />
            </Link>
          )}
        </Panel>

        <Panel title="Explore os detalhes" subtitle="Cada aba responde uma pergunta" className="lg:col-span-2">
          <ul className="space-y-2">
            {explore.map((item) => (
              <li key={item.title}>
                <Link
                  to={item.to}
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 transition-all hover:border-primary/40 hover:bg-primary/5"
                >
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-lg text-primary" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-800">{item.title}</span>
                    <span className="block text-xs text-slate-500">{item.question}</span>
                    <span className="mt-0.5 block truncate text-xs font-medium text-slate-700">{item.highlight}</span>
                  </span>
                  <HiArrowRight className="flex-shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
