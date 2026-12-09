import type { Priority } from '../../../services/dashboard';
import { priorityMeta } from '@/lib/ticket-meta';
import { cn } from '@/lib/utils';

// Mesmas cores da lista de chamados (lib/ticket-meta); sempre com o rótulo, nunca só a cor
export function PriorityBadge({ priority }: { priority: Priority }) {
  const meta = priorityMeta(priority);
  return (
    <span className={cn('inline-flex w-[72px] flex-shrink-0 items-center justify-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold', meta.badge)}>
      <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden="true" />
      {priority}
    </span>
  );
}
