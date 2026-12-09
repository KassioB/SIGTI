import type { Snapshot } from '../../../services/dashboard';
import { formatDuration } from '../format';
import { PriorityBadge } from './PriorityBadge';

export function PriorityTable({ byPriority }: { byPriority: Snapshot['byPriority'] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-slate-400">
          <th className="pb-2 font-medium">Prioridade</th>
          <th className="pb-2 text-right font-medium">Prazo</th>
          <th className="pb-2 text-right font-medium">Abertos</th>
          <th className="pb-2 text-right font-medium">Atrasados</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {byPriority.map((row) => (
          <tr key={row.priority}>
            <td className="py-2.5">
              <PriorityBadge priority={row.priority} />
            </td>
            <td className="py-2.5 text-right text-slate-500">{formatDuration(row.slaHours)}</td>
            <td className="py-2.5 text-right font-semibold tabular-nums text-slate-900">{row.open}</td>
            <td className={`py-2.5 text-right font-semibold tabular-nums ${row.overdue > 0 ? 'text-critical-foreground' : 'text-slate-400'}`}>
              {row.overdue}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
