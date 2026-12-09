import type { PeriodData } from '../../../services/dashboard';
import { formatDuration } from '../format';
import { PriorityBadge } from './PriorityBadge';
import { EmptyState } from './Panel';

export function SlaTable({ rows }: { rows: PeriodData['slaByPriority'] }) {
  if (rows.every((row) => row.resolved === 0)) return <EmptyState>Nenhum chamado finalizado no período.</EmptyState>;

  return (
    <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
      <table className="w-full min-w-[440px] text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-400">
            <th scope="col" className="pb-2 font-medium">Prioridade</th>
            <th scope="col" className="pb-2 text-right font-medium">Prazo</th>
            <th scope="col" className="pb-2 text-right font-medium">Finalizados</th>
            <th scope="col" className="pb-2 pl-4 font-medium">Dentro do prazo</th>
            <th scope="col" className="pb-2 text-right font-medium">Mediana</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.priority}>
              <td className="py-3">
                <PriorityBadge priority={row.priority} />
              </td>
              <td className="py-3 text-right text-slate-500">{formatDuration(row.targetHours)}</td>
              <td className="py-3 text-right font-semibold tabular-nums text-slate-900">{row.resolved}</td>
              <td className="py-3 pl-4">
                {row.compliance === null ? (
                  <span className="text-slate-400">—</span>
                ) : (
                  <div className="flex items-center gap-2" title={`${row.withinSla} de ${row.resolved} dentro do prazo`}>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${row.compliance}%` }} />
                    </div>
                    <span className="font-semibold tabular-nums text-slate-900">{row.compliance}%</span>
                  </div>
                )}
              </td>
              <td className={`py-3 text-right tabular-nums ${row.resolutionMedianHours !== null && row.resolutionMedianHours > row.targetHours ? 'font-semibold text-critical-foreground' : 'text-slate-600'}`}>
                {formatDuration(row.resolutionMedianHours)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
