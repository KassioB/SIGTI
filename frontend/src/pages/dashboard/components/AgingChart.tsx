import type { Snapshot } from '../../../services/dashboard';
import { EmptyState } from './Panel';

// Rampa sequencial de um só tom: quanto mais antigo, mais escuro
const RAMP = ['#c9c5f3', '#9d96e8', '#7066e2', '#3f379f'];

export function AgingChart({ aging }: { aging: Snapshot['aging'] }) {
  const max = Math.max(...aging.map((a) => a.count));
  if (max === 0) return <EmptyState>Nenhum chamado em aberto.</EmptyState>;

  return (
    <div className="flex h-44 items-end gap-3" role="img" aria-label="Chamados abertos por tempo desde a abertura">
      {aging.map((bucket, i) => (
        <div key={bucket.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${bucket.label}: ${bucket.count}`}>
          <span className="text-sm font-semibold tabular-nums text-slate-900">{bucket.count}</span>
          <div
            className="w-full max-w-14 rounded-t transition-opacity group-hover:opacity-80"
            style={{ height: `${Math.max(2, (bucket.count / max) * 100)}%`, background: RAMP[i] }}
          />
          <span className="text-center text-[11px] leading-tight text-slate-500">{bucket.label}</span>
        </div>
      ))}
    </div>
  );
}
