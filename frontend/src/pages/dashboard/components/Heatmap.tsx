import { useState } from 'react';
import { EMPTY_CELL, SEQUENTIAL_RAMP } from '../palette';
import { WEEKDAYS } from '../format';
import { EmptyState } from './Panel';

// Segunda a domingo (o backend indexa 0 = domingo)
const ROW_ORDER = [1, 2, 3, 4, 5, 6, 0];
const HOURS = Array.from({ length: 24 }, (_, h) => h);

const plural = (n: number) => `${n} ${n === 1 ? 'chamado' : 'chamados'}`;

export function Heatmap({ data }: { data: number[][] }) {
  const [hover, setHover] = useState<{ day: number; hour: number } | null>(null);
  const max = Math.max(0, ...data.flat());
  if (max === 0) return <EmptyState>Nenhum chamado aberto no período.</EmptyState>;

  // Quantiza em 5 tons: 1 chamado já sai do vazio, o máximo fica no tom mais escuro
  const color = (count: number) =>
    count === 0 ? EMPTY_CELL : SEQUENTIAL_RAMP[Math.ceil((count / max) * SEQUENTIAL_RAMP.length) - 1];

  let peak = { day: 1, hour: 0, count: 0 };
  for (const day of ROW_ORDER) {
    for (const hour of HOURS) {
      const count = data[day]![hour]!;
      if (count > peak.count) peak = { day, hour, count };
    }
  }

  const describe = (day: number, hour: number) => `${WEEKDAYS[day]}, ${hour}h às ${hour + 1}h`;
  const readout = hover
    ? `${describe(hover.day, hover.hour)}: ${plural(data[hover.day]![hover.hour]!)}`
    : `Pico: ${describe(peak.day, peak.hour).toLowerCase()} (${plural(peak.count)})`;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">{readout}</p>
        <div className="flex items-center gap-1.5 text-xs text-slate-500" aria-hidden="true">
          Menos
          {[EMPTY_CELL, ...SEQUENTIAL_RAMP].map((c) => (
            <span key={c} className="h-3 w-3 rounded-[3px]" style={{ background: c }} />
          ))}
          Mais
        </div>
      </div>

      <div
        className="grid gap-[3px]"
        style={{ gridTemplateColumns: '2.5rem repeat(24, minmax(0, 1fr))' }}
        role="img"
        aria-label={`Chamados abertos por dia da semana e hora. ${readout}.`}
        onPointerLeave={() => setHover(null)}
      >
        {ROW_ORDER.map((day) => (
          <div key={day} className="contents">
            <span className="flex items-center text-[11px] text-slate-500">{WEEKDAYS[day]!.slice(0, 3)}</span>
            {HOURS.map((hour) => {
              const count = data[day]![hour]!;
              const active = hover?.day === day && hover.hour === hour;
              return (
                <div
                  key={hour}
                  className={`h-6 rounded-[3px] ${active ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                  style={{ background: color(count) }}
                  onPointerEnter={() => setHover({ day, hour })}
                />
              );
            })}
          </div>
        ))}
        <span />
        {HOURS.map((hour) => (
          <span key={hour} className="pt-1 text-center text-[10px] text-slate-400">
            {hour % 3 === 0 ? `${hour}h` : ''}
          </span>
        ))}
      </div>
    </div>
  );
}
