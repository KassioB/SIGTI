import type { ReactNode } from 'react';
import { HiArrowTrendingUp, HiArrowTrendingDown, HiMinus } from 'react-icons/hi2';
import type { Delta } from '../format';

interface StatTileProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  hint?: ReactNode;
  delta?: Delta | null;
  /** Destaca o valor quando ele exige ação (ex.: chamados atrasados) */
  alert?: boolean;
}

const deltaStyles = {
  good: 'text-emerald-700 bg-emerald-50',
  bad: 'text-rose-700 bg-rose-50',
  neutral: 'text-slate-600 bg-slate-100',
};

export function StatTile({ label, value, icon, hint, delta, alert = false }: StatTileProps) {
  const DeltaIcon = delta?.direction === 'up' ? HiArrowTrendingUp : delta?.direction === 'down' ? HiArrowTrendingDown : HiMinus;

  return (
    <div
      className={`relative rounded-2xl border bg-white p-5 shadow-sm ${
        alert ? 'border-rose-200 ring-1 ring-rose-100' : 'border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-lg text-base ${
            alert ? 'bg-rose-50 text-rose-600' : 'bg-primary/10 text-primary'
          }`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <p className={`mt-3 font-display text-3xl font-extrabold tracking-tight ${alert ? 'text-rose-600' : 'text-slate-900'}`}>
        {value}
      </p>
      {delta && (
        <p className={`mt-3 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${deltaStyles[delta.tone]}`}>
          <DeltaIcon aria-hidden="true" />
          {delta.text}
        </p>
      )}
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
