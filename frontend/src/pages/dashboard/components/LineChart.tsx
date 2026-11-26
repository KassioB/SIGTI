import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDayMonth } from '../format';
import { EmptyState } from './Panel';

const HEIGHT = 220;
const PAD = { top: 12, right: 12, bottom: 28, left: 32 };

interface LineChartProps<K extends string> {
  series: ({ date: string } & Record<K, number>)[];
  lines: readonly { key: K; label: string; color: string }[];
  bucket: 'day' | 'week';
  ariaLabel: string;
  emptyText: string;
}

export function LineChart<K extends string>({ series, lines, bucket, ariaLabel, emptyText }: LineChartProps<K>) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [hover, setHover] = useState<number | null>(null);

  // Ajusta a largura do SVG ao container sem depender de biblioteca
  useEffect(() => {
    const node = wrapperRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry!.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const { max, ticks, x, y } = useMemo(() => {
    const peak = Math.max(1, ...series.flatMap((d) => lines.map((line) => d[line.key])));
    const step = Math.max(1, Math.ceil(peak / 4));
    const top = step * 4;
    const innerW = width - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;
    return {
      max: top,
      ticks: [0, step, step * 2, step * 3, top],
      x: (i: number) => PAD.left + (series.length <= 1 ? innerW / 2 : (i / (series.length - 1)) * innerW),
      y: (v: number) => PAD.top + innerH - (v / top) * innerH,
    };
  }, [series, lines, width]);

  const total = series.reduce((n, d) => n + lines.reduce((m, line) => m + d[line.key], 0), 0);
  const unit = bucket === 'week' ? 'semana' : 'dia';

  const labelEvery = Math.ceil(series.length / Math.max(2, Math.floor(width / 70)));
  const path = (key: K) =>
    series.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');

  const handleMove = (event: React.PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    setHover(Math.min(series.length - 1, Math.max(0, Math.round(ratio * (series.length - 1)))));
  };

  const hovered = hover !== null ? series[hover] : null;
  const last = series.length - 1;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-slate-600" aria-hidden="true">
        {/* Uma série só dispensa legenda: o título do painel já diz o que é */}
        {lines.length > 1 &&
          lines.map((line) => (
            <span key={line.key} className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full" style={{ background: line.color }} />
              {line.label}
            </span>
          ))}
        <span className="text-slate-400">por {unit}</span>
      </div>

      <div ref={wrapperRef} className="relative">
        {total === 0 ? (
          <EmptyState>{emptyText}</EmptyState>
        ) : (
          <svg width={width} height={HEIGHT} role="img" aria-label={ariaLabel}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="#efeff4" />
                <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-slate-400 text-[10px]">
                  {t}
                </text>
              </g>
            ))}
            {series.map((d, i) =>
              i % labelEvery === 0 || i === last ? (
                <text key={d.date} x={x(i)} y={HEIGHT - 8} textAnchor="middle" className="fill-slate-400 text-[10px]">
                  {formatDayMonth(d.date)}
                </text>
              ) : null,
            )}

            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={y(0)} stroke="#cdcdd9" />}

            {lines.map((line) => (
              <path
                key={line.key}
                d={path(line.key)}
                fill="none"
                stroke={line.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

            {hover !== null &&
              lines.map((line) => (
                <circle key={line.key} cx={x(hover)} cy={y(series[hover]![line.key])} r={4} fill={line.color} stroke="#fff" strokeWidth={2} />
              ))}

            <rect
              x={PAD.left}
              y={PAD.top}
              width={width - PAD.left - PAD.right}
              height={HEIGHT - PAD.top - PAD.bottom}
              fill="transparent"
              onPointerMove={handleMove}
              onPointerLeave={() => setHover(null)}
            />
          </svg>
        )}

        {hovered && hover !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg"
            style={{ left: Math.min(Math.max(x(hover) - 70, 0), width - 150) }}
          >
            <p className="mb-1 font-semibold">
              {bucket === 'week' ? 'Semana de ' : ''}
              {formatDayMonth(hovered.date)}
            </p>
            {lines.map((line) => (
              <p key={line.key} className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: line.color }} />
                <span className="text-white/70">{line.label}</span>
                <span className="ml-auto pl-3 font-semibold tabular-nums">{hovered[line.key]}</span>
              </p>
            ))}
          </div>
        )}
      </div>

      <p className="sr-only">
        Escala de 0 a {max} chamados por {unit}.
      </p>
    </div>
  );
}
