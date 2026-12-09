import type { ReactNode } from 'react';
import { PiTrendUpBold, PiTrendDownBold, PiMinusBold } from 'react-icons/pi';
import type { Delta } from '../format';

interface StatTileProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  hint?: ReactNode;
  delta?: Delta | null;
  /** Destaca o valor quando ele exige ação (ex.: chamados atrasados) */
  alert?: boolean;
  /** Com onClick, o cartão vira um filtro clicável */
  onClick?: () => void;
  active?: boolean;
}

const deltaStyles = {
  good: 'text-success-foreground bg-success-soft',
  bad: 'text-critical-foreground bg-critical-soft',
  neutral: 'text-slate-600 bg-slate-100',
};

export function StatTile({ label, value, icon, hint, delta, alert = false, onClick, active = false }: StatTileProps) {
  const DeltaIcon = delta?.direction === 'up' ? PiTrendUpBold : delta?.direction === 'down' ? PiTrendDownBold : PiMinusBold;

  const frame = active
    ? 'border-primary ring-2 ring-primary/20'
    : alert
      ? 'border-critical/30 ring-1 ring-critical/10'
      : 'border-slate-200';
  const className = `relative w-full rounded-2xl border bg-white p-5 text-left shadow-sm ${frame} ${
    onClick ? 'transition hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40' : ''
  }`;

  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span
          className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-base ${
            alert ? 'bg-critical-soft text-critical-foreground' : 'bg-primary/10 text-primary'
          }`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <p className={`mt-3 font-display text-3xl font-extrabold tracking-tight tabular-nums ${alert ? 'text-critical-foreground' : 'text-slate-900'}`}>
        {value}
      </p>
      {delta && (
        <p className={`mt-3 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${deltaStyles[delta.tone]}`}>
          <DeltaIcon aria-hidden="true" />
          {delta.text}
        </p>
      )}
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </>
  );

  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={active} className={className}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}
