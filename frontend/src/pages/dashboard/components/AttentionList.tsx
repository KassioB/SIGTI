import { Link } from 'react-router';
import { HiOutlineExclamationTriangle, HiOutlineClock } from 'react-icons/hi2';
import type { AttentionTicket } from '../../../services/dashboard';
import { formatDuration } from '../format';
import { PriorityBadge } from './PriorityBadge';
import { EmptyState } from './Panel';

export function AttentionList({ tickets }: { tickets: AttentionTicket[] }) {
  if (tickets.length === 0) return <EmptyState>Nenhum chamado em atendimento no momento.</EmptyState>;

  return (
    <ul className="-mx-2 divide-y divide-slate-100">
      {tickets.map((t) => {
        const overdue = t.slaRemainingHours < 0;
        return (
          <li key={t.id}>
            <Link to="/chamados" className="flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-slate-50">
              <PriorityBadge priority={t.prioridade} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">{t.titulo}</p>
                <p className="truncate text-xs text-slate-500">
                  {t.protocolo} · {t.solicitante} · {t.status}
                </p>
              </div>
              <span
                className={`inline-flex flex-shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  overdue ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {overdue ? <HiOutlineExclamationTriangle aria-hidden="true" /> : <HiOutlineClock aria-hidden="true" />}
                {overdue ? `Atrasado ${formatDuration(t.slaRemainingHours)}` : `Vence em ${formatDuration(t.slaRemainingHours)}`}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
