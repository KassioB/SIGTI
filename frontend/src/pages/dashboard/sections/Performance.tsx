import {
  HiOutlinePlusCircle,
  HiOutlineCheckCircle,
  HiOutlineArrowPath,
  HiOutlineBolt,
  HiOutlineChatBubbleBottomCenterText,
  HiOutlineShieldCheck,
} from 'react-icons/hi2';

import { useDashboard } from '../context';
import { computeDelta, formatDuration } from '../format';
import { CREATED_RESOLVED_LINES, OPEN_LINE } from '../palette';
import { Panel } from '../components/Panel';
import { StatTile } from '../components/StatTile';
import { LineChart } from '../components/LineChart';
import { ColumnChart } from '../components/ColumnChart';
import { SlaTable } from '../components/SlaTable';
import { SectionSkeleton } from '../components/SectionSkeleton';

export default function Performance() {
  const { summary } = useDashboard();
  if (!summary) return <SectionSkeleton />;

  const { period } = summary;
  const { current: cur, previous: prev } = period;
  const reopenRate = cur.resolved > 0 ? Math.round((cur.reopened / cur.resolved) * 100) : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatTile
          label="Abertos"
          value={cur.created}
          icon={<HiOutlinePlusCircle />}
          delta={computeDelta(cur.created, prev.created, 'none')}
        />
        <StatTile
          label="Finalizados"
          value={cur.resolved}
          icon={<HiOutlineCheckCircle />}
          delta={computeDelta(cur.resolved, prev.resolved, 'up')}
        />
        <StatTile
          label="Reabertos"
          value={cur.reopened}
          icon={<HiOutlineArrowPath />}
          delta={computeDelta(cur.reopened, prev.reopened, 'down')}
          hint={reopenRate === null ? 'Nenhum finalizado no período' : `${reopenRate}% dos finalizados voltaram`}
        />
        <StatTile
          label="Tempo de resolução"
          value={formatDuration(cur.resolutionMedianHours)}
          icon={<HiOutlineBolt />}
          delta={computeDelta(cur.resolutionMedianHours, prev.resolutionMedianHours, 'down')}
          hint="Mediana, da abertura à finalização"
        />
        <StatTile
          label="Primeira resposta"
          value={formatDuration(cur.firstResponseMedianHours)}
          icon={<HiOutlineChatBubbleBottomCenterText />}
          delta={computeDelta(cur.firstResponseMedianHours, prev.firstResponseMedianHours, 'down')}
          hint="Mediana, até sair de Para Fazer"
        />
        <StatTile
          label="Dentro do prazo"
          value={cur.slaCompliance === null ? '—' : `${cur.slaCompliance}%`}
          icon={<HiOutlineShieldCheck />}
          delta={computeDelta(cur.slaCompliance, prev.slaCompliance, 'up', 'points')}
          hint="Dos finalizados no período"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Abertos × finalizados" subtitle="Quando a linha de abertos fica acima, a fila está crescendo">
          <LineChart
            series={period.series}
            lines={CREATED_RESOLVED_LINES}
            bucket={period.bucket}
            ariaLabel="Chamados abertos e finalizados ao longo do período"
            emptyText="Nenhum chamado aberto ou finalizado no período."
          />
        </Panel>
        <Panel title="Tamanho da fila" subtitle="Chamados em aberto ao fim de cada dia">
          <LineChart
            series={period.series}
            lines={OPEN_LINE}
            bucket={period.bucket}
            ariaLabel="Chamados em aberto ao longo do período"
            emptyText="Nenhum chamado em aberto no período."
          />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Prazo por prioridade" subtitle="Finalizados no período; a mediana fica em vermelho quando passa do prazo">
          <SlaTable rows={period.slaByPriority} />
        </Panel>
        <Panel title="Tempo até resolver" subtitle="Da abertura à finalização, para os finalizados no período">
          <ColumnChart
            items={period.resolutionDistribution.map((b) => ({ label: b.label, value: b.count }))}
            ariaLabel="Distribuição do tempo de resolução"
            emptyText="Nenhum chamado finalizado no período."
          />
        </Panel>
      </div>
    </div>
  );
}
