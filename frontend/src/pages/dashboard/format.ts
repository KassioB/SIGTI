// Duração e data/hora vêm de lib/format, as mesmas da lista de chamados
export { formatDuration, formatDateTime } from '@/lib/format';

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** "2024-03-07" → "07/03" */
export function formatDayMonth(isoDate: string): string {
  const [, m, d] = isoDate.split('-');
  return `${d}/${m}`;
}

type DeltaTone = 'good' | 'bad' | 'neutral';

export interface Delta {
  text: string;
  tone: DeltaTone;
  direction: 'up' | 'down' | 'flat';
}

/**
 * Variação em relação ao período anterior.
 * `better` diz se subir é bom ("up"), ruim ("down") ou indiferente ("none").
 */
export function computeDelta(
  current: number | null,
  previous: number | null,
  better: 'up' | 'down' | 'none',
  unit: 'percent' | 'points' = 'percent',
): Delta | null {
  if (current === null || previous === null) return null;
  if (unit === 'percent' && previous === 0) return null;

  const diff = unit === 'points' ? current - previous : ((current - previous) / previous) * 100;
  const rounded = Math.round(diff);
  if (rounded === 0) return { text: 'igual ao período anterior', tone: 'neutral', direction: 'flat' };

  const direction = rounded > 0 ? 'up' : 'down';
  const tone: DeltaTone = better === 'none' ? 'neutral' : direction === better ? 'good' : 'bad';
  const sign = rounded > 0 ? '+' : '−';
  const suffix = unit === 'points' ? ' p.p.' : '%';
  return { text: `${sign}${Math.abs(rounded)}${suffix} vs período anterior`, tone, direction };
}
