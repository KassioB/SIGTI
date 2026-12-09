import { PiClockBold, PiWarningBold, PiPauseCircleBold } from 'react-icons/pi';
import type { QueueTicket } from '../../../services/dashboard';
import { formatDuration } from '../format';

// Cores de status reservadas: sempre com ícone e texto, nunca sozinhas
const STYLES = {
  overdue: 'bg-critical-soft text-critical-foreground',
  due_soon: 'bg-waiting-soft text-waiting-foreground',
  on_track: 'bg-slate-100 text-slate-600',
  paused: 'bg-slate-100 text-slate-500',
};

export function SlaChip({ ticket }: { ticket: Pick<QueueTicket, 'slaState' | 'slaRemainingHours'> }) {
  const { slaState, slaRemainingHours } = ticket;
  const Icon = slaState === 'overdue' ? PiWarningBold : slaState === 'paused' ? PiPauseCircleBold : PiClockBold;
  const text =
    slaState === 'overdue'
      ? `Atrasado ${formatDuration(slaRemainingHours)}`
      : slaState === 'paused'
        ? 'Pausado: aguarda cliente'
        : `Vence em ${formatDuration(slaRemainingHours)}`;

  return (
    <span className={`inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STYLES[slaState]}`}>
      <Icon aria-hidden="true" />
      {text}
    </span>
  );
}
