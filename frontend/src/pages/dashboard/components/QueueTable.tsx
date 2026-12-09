import { PiCaretUpBold, PiCaretDownBold } from 'react-icons/pi';
import type { QueueTicket } from '../../../services/dashboard';
import { formatDateTime, formatDuration } from '../format';
import { PriorityBadge } from './PriorityBadge';
import { SlaChip } from './SlaChip';
import { historyStatusLabel } from '@/lib/ticket-meta';
import { EmptyState } from './Panel';

export type QueueSortKey = 'sla' | 'age' | 'priority';
export interface QueueSort {
  key: QueueSortKey;
  dir: 'asc' | 'desc';
}

interface QueueTableProps {
  tickets: QueueTicket[];
  sort: QueueSort;
  onSort: (key: QueueSortKey) => void;
  onOpen: (id: string) => void;
}

function SortHeader({ label, sortKey, sort, onSort, className = '' }: { label: string; sortKey: QueueSortKey; className?: string } & Pick<QueueTableProps, 'sort' | 'onSort'>) {
  const active = sort.key === sortKey;
  const Icon = active && sort.dir === 'desc' ? PiCaretDownBold : PiCaretUpBold;
  return (
    <th scope="col" className={`pb-2 font-medium ${className}`} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 transition-colors hover:text-slate-700 ${active ? 'text-slate-700' : ''}`}
      >
        {label}
        <Icon className={active ? 'opacity-100' : 'opacity-0'} aria-hidden="true" />
      </button>
    </th>
  );
}

export function QueueTable({ tickets, sort, onSort, onOpen }: QueueTableProps) {
  if (tickets.length === 0) return <EmptyState>Nenhum chamado com esses filtros.</EmptyState>;

  return (
    <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-400">
            <SortHeader label="Prioridade" sortKey="priority" sort={sort} onSort={onSort} />
            <th scope="col" className="pb-2 font-medium">Chamado</th>
            <th scope="col" className="pb-2 font-medium">Categoria</th>
            <th scope="col" className="pb-2 font-medium">Etapa</th>
            <SortHeader label="Aberto há" sortKey="age" sort={sort} onSort={onSort} />
            <SortHeader label="Prazo" sortKey="sla" sort={sort} onSort={onSort} className="text-right" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tickets.map((t) => (
            <tr
              key={t.id}
              className="cursor-pointer transition-colors hover:bg-slate-50 focus-within:bg-slate-50"
              onClick={() => onOpen(t.id)}
            >
              <td className="py-3 pr-3">
                <PriorityBadge priority={t.prioridade} />
              </td>
              <td className="max-w-[280px] py-3 pr-3">
                {/* O botão deixa a linha acessível pelo teclado */}
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpen(t.id);
                  }}
                  className="block max-w-full truncate text-left font-semibold text-slate-800 hover:text-primary focus-visible:outline-none focus-visible:text-primary"
                >
                  {t.titulo}
                </button>
                <p className="truncate text-xs text-slate-500">
                  {t.protocolo} · {t.solicitante}
                </p>
              </td>
              <td className="max-w-[180px] truncate py-3 pr-3 text-slate-600">{t.categoria ?? '—'}</td>
              <td className="whitespace-nowrap py-3 pr-3 text-slate-600">{historyStatusLabel(t.status)}</td>
              <td className="whitespace-nowrap py-3 pr-3 tabular-nums text-slate-600" title={`Aberto em ${formatDateTime(t.createdAt)}`}>
                {formatDuration(t.ageHours)}
              </td>
              <td className="py-3 text-right">
                <SlaChip ticket={t} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
