import { useDashboard } from '../context';
import { formatDuration } from '../format';
import { Panel } from '../components/Panel';
import { RankedBars } from '../components/RankedBars';
import { Heatmap } from '../components/Heatmap';
import { SectionSkeleton } from '../components/SectionSkeleton';

export default function Demand() {
  const { summary } = useDashboard();
  if (!summary) return <SectionSkeleton />;

  const { period } = summary;
  const total = period.current.created;
  const share = (count: number) => (total > 0 ? `${Math.round((count / total) * 100)}% do total` : '');

  return (
    <div className="space-y-6">
      <Panel title="Quando os chamados chegam" subtitle="Abertura por dia da semana e hora; ajuda a planejar a escala da equipe">
        <Heatmap data={period.heatmap} />
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Categorias" subtitle="Chamados abertos no período, com tempo e prazo dos já finalizados" className="lg:col-span-2">
          <RankedBars
            emptyText="Nenhum chamado no período."
            items={period.byCategory.map((c) => ({
              name: c.name,
              value: c.count,
              detail:
                c.resolved > 0
                  ? `${share(c.count)} · ${c.resolved} finalizado${c.resolved > 1 ? 's' : ''} · mediana ${formatDuration(c.resolutionMedianHours)}${c.slaCompliance === null ? '' : ` · ${c.slaCompliance}% no prazo`}`
                  : `${share(c.count)} · nenhum finalizado ainda`,
            }))}
          />
        </Panel>
        <Panel title="Classificação" subtitle="Tipo de pedido informado na abertura">
          <RankedBars
            emptyText="Nenhum chamado no período."
            items={period.byClassification.map((c) => ({ name: c.name, value: c.count, detail: share(c.count) }))}
          />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Unidades" subtitle="De onde vêm os chamados">
          <RankedBars
            emptyText="Nenhum solicitante com unidade no período."
            items={period.byUnit.map((u) => ({ name: u.name, value: u.count }))}
          />
        </Panel>
        <Panel title="Solicitantes" subtitle="Quem mais abriu chamados no período">
          <RankedBars
            emptyText="Nenhum chamado no período."
            items={period.topRequesters.map((r) => ({ name: r.name, value: r.count }))}
          />
        </Panel>
        <Panel title="Equipamentos" subtitle="Os que mais deram problema; candidatos a manutenção ou troca">
          <RankedBars
            emptyText="Nenhum equipamento vinculado no período."
            items={period.topEquipment.map((e) => ({ name: e.name, value: e.count }))}
          />
        </Panel>
      </div>
    </div>
  );
}
