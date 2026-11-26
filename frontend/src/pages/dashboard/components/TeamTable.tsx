import type { TeamMember } from '../../../services/dashboard';
import { formatDuration } from '../format';
import { getInitials } from '../../../utils/initials';
import { EmptyState } from './Panel';

export function TeamTable({ team }: { team: TeamMember[] }) {
  if (team.length === 0) return <EmptyState>Ninguém movimentou ou comentou chamados no período.</EmptyState>;
  const maxResolved = Math.max(1, ...team.map((m) => m.resolved));

  return (
    <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-400">
            <th scope="col" className="pb-2 font-medium">Pessoa</th>
            <th scope="col" className="pb-2 font-medium">Finalizados</th>
            <th scope="col" className="pb-2 text-right font-medium">1ªs respostas</th>
            <th scope="col" className="pb-2 text-right font-medium" title="Da abertura até essa pessoa tirar o chamado de Para Fazer">
              1ª resposta (mediana)
            </th>
            <th scope="col" className="pb-2 text-right font-medium" title="Da abertura até essa pessoa finalizar o chamado">
              Até finalizar (mediana)
            </th>
            <th scope="col" className="pb-2 text-right font-medium">Movimentações</th>
            <th scope="col" className="pb-2 text-right font-medium">Comentários</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {team.map((member) => (
            <tr key={member.username}>
              <td className="py-3 pr-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary" aria-hidden="true">
                    {getInitials(member.nome)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">{member.nome}</p>
                    <p className="truncate text-xs text-slate-400">@{member.username}</p>
                  </div>
                </div>
              </td>
              <td className="py-3 pr-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 text-right font-semibold tabular-nums text-slate-900">{member.resolved}</span>
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(member.resolved / maxResolved) * 100}%` }} />
                  </div>
                </div>
              </td>
              <td className="py-3 text-right tabular-nums text-slate-700">{member.firstResponses}</td>
              <td className="py-3 text-right tabular-nums text-slate-600">{formatDuration(member.firstResponseMedianHours)}</td>
              <td className="py-3 text-right tabular-nums text-slate-600">{formatDuration(member.resolutionMedianHours)}</td>
              <td className="py-3 text-right tabular-nums text-slate-700">{member.moves}</td>
              <td className="py-3 text-right tabular-nums text-slate-700">{member.comments}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
