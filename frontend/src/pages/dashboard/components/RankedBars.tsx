import { EmptyState } from './Panel';

interface RankedBarsProps {
  items: { name: string; value: number; detail?: string }[];
  emptyText: string;
}

export function RankedBars({ items, emptyText }: RankedBarsProps) {
  if (items.length === 0) return <EmptyState>{emptyText}</EmptyState>;
  const max = Math.max(...items.map((i) => i.value));

  return (
    <ul className="space-y-3.5">
      {items.map((item) => (
        <li key={item.name} title={`${item.name}: ${item.value}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-slate-700">{item.name}</span>
            <span className="flex-shrink-0 font-semibold tabular-nums text-slate-900">{item.value}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-primary" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
          {item.detail && <p className="mt-1 text-xs text-slate-400">{item.detail}</p>}
        </li>
      ))}
    </ul>
  );
}
