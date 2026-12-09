import type { QueueTicket } from '../../../services/dashboard';
import { PriorityBadge } from './PriorityBadge';
import { SlaChip } from './SlaChip';
import { EmptyState } from './Panel';
import { historyStatusLabel } from '@/lib/ticket-meta';

export function AttentionList({ tickets, onOpen }: { tickets: QueueTicket[]; onOpen: (id: string) => void }) {
  if (tickets.length === 0) return <EmptyState>Nenhum chamado em atendimento no momento.</EmptyState>;

  return (
    <ul className="-mx-2 divide-y divide-slate-100">
      {tickets.map((t) => (
        <li key={t.id}>
          <button
            type="button"
            onClick={() => onOpen(t.id)}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
          >
            <PriorityBadge priority={t.prioridade} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">{t.titulo}</p>
              <p className="truncate text-xs text-slate-500">
                {t.protocolo} · {t.solicitante} · {historyStatusLabel(t.status)}
              </p>
            </div>
            <SlaChip ticket={t} />
          </button>
        </li>
      ))}
    </ul>
  );
}
