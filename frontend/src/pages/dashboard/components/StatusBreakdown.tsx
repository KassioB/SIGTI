import type { Snapshot, OpenState } from '../../../services/dashboard';
import { EmptyState } from './Panel';

// Mesmas cores das colunas do quadro (validadas para daltonismo como conjunto)
const STATE_COLORS: Record<OpenState, string> = {
  backlog: '#eda100',
  in_progress: '#4f46c8',
  waiting: '#1baf7a',
};

export function StatusBreakdown({ byStatus }: { byStatus: Snapshot['byStatus'] }) {
  const total = byStatus.reduce((n, s) => n + s.count, 0);
  if (total === 0) return <EmptyState>Nenhum chamado em aberto.</EmptyState>;

  return (
    <div>
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Distribuição dos chamados abertos por etapa">
        {byStatus
          .filter((s) => s.count > 0)
          .map((s) => (
            <div
              key={s.state}
              className="h-full first:rounded-l-full last:rounded-r-full"
              style={{ width: `${(s.count / total) * 100}%`, background: STATE_COLORS[s.state] }}
              title={`${s.label}: ${s.count}`}
            />
          ))}
      </div>
      <ul className="mt-4 space-y-2.5">
        {byStatus.map((s) => (
          <li key={s.state} className="flex items-center gap-2.5 text-sm">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: STATE_COLORS[s.state] }} aria-hidden="true" />
            <span className="text-slate-700">{s.label}</span>
            <span className="ml-auto font-semibold tabular-nums text-slate-900">{s.count}</span>
            <span className="w-10 text-right text-xs tabular-nums text-slate-400">{Math.round((s.count / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
