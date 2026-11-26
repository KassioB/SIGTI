import { useState } from 'react';
import { PRIMARY } from '../palette';
import { EmptyState } from './Panel';

interface ColumnChartProps {
  items: { label: string; value: number }[];
  /** Uma cor por coluna (rampa sequencial) ou a cor principal para todas */
  colors?: string[];
  ariaLabel: string;
  emptyText: string;
}

export function ColumnChart({ items, colors, ariaLabel, emptyText }: ColumnChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const total = items.reduce((n, item) => n + item.value, 0);
  if (total === 0) return <EmptyState>{emptyText}</EmptyState>;
  const max = Math.max(...items.map((item) => item.value));

  return (
    <div className="flex h-48 items-end gap-2 sm:gap-3" role="img" aria-label={ariaLabel}>
      {items.map((item, i) => (
        <div
          key={item.label}
          className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
          onPointerEnter={() => setHover(i)}
          onPointerLeave={() => setHover(null)}
        >
          {hover === i && (
            <div className="pointer-events-none absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg">
              {item.value} {item.value === 1 ? 'chamado' : 'chamados'} · {Math.round((item.value / total) * 100)}%
            </div>
          )}
          <span className="text-sm font-semibold tabular-nums text-slate-900">{item.value}</span>
          <div
            className={`w-full max-w-14 rounded-t transition-opacity ${hover !== null && hover !== i ? 'opacity-60' : ''}`}
            style={{ height: `${Math.max(2, (item.value / max) * 100)}%`, background: colors?.[i] ?? PRIMARY }}
          />
          <span className="text-center text-[11px] leading-tight text-slate-500">{item.label}</span>
        </div>
      ))}
    </div>
  );
}
