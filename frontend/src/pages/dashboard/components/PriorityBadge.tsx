import type { Priority } from '../../../services/dashboard';

// Cores de status reservadas: sempre acompanhadas do rótulo, nunca sozinhas
const STYLES: Record<Priority, string> = {
  'Crítica': 'bg-rose-50 text-rose-700 ring-rose-200',
  'Alta': 'bg-orange-50 text-orange-700 ring-orange-200',
  'Média': 'bg-amber-50 text-amber-700 ring-amber-200',
  'Baixa': 'bg-slate-100 text-slate-600 ring-slate-200',
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`inline-flex w-16 flex-shrink-0 justify-center rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${STYLES[priority]}`}>
      {priority}
    </span>
  );
}
