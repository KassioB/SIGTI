import {
  PiUsersThreeBold,
  PiHandBold,
  PiCheckCircleBold,
  PiChatsBold,
} from 'react-icons/pi';

import { useDashboard } from '../context';
import { Panel } from '../components/Panel';
import { StatTile } from '../components/StatTile';
import { TeamTable } from '../components/TeamTable';
import { SectionSkeleton } from '../components/SectionSkeleton';

export default function Team() {
  const { summary } = useDashboard();
  if (!summary) return <SectionSkeleton />;

  const { team } = summary;
  const sum = (key: 'firstResponses' | 'resolved' | 'comments') => team.reduce((n, m) => n + m[key], 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Pessoas ativas" value={team.length} icon={<PiUsersThreeBold />} hint="Moveram ou comentaram chamados" />
        <StatTile label="Primeiras respostas" value={sum('firstResponses')} icon={<PiHandBold />} hint="Chamados tirados de Para Fazer" />
        <StatTile label="Finalizações" value={sum('resolved')} icon={<PiCheckCircleBold />} hint="Chamados arquivados" />
        <StatTile label="Comentários" value={sum('comments')} icon={<PiChatsBold />} hint="Registrados nos chamados" />
      </div>

      <Panel title="Atendimento por pessoa" subtitle="A partir de quem moveu os cards no quadro e de quem comentou no período">
        <TeamTable team={team} />
        <p className="mt-4 text-xs text-slate-400">
          Os tempos medianos contam desde a abertura do chamado, então incluem a espera antes de a pessoa assumir.
        </p>
      </Panel>
    </div>
  );
}
