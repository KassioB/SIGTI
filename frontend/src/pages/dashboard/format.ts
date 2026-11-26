const number1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

/** Duração legível a partir de horas: "45 min", "6,5 h", "3,2 dias". */
export function formatDuration(hours: number | null): string {
  if (hours === null) return '—';
  const abs = Math.abs(hours);
  if (abs < 1) return `${Math.round(abs * 60)} min`;
  if (abs < 48) return `${number1.format(abs)} h`;
  return `${number1.format(abs / 24)} dias`;
}

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** ISO → "07/03/2024 14:30" no horário do navegador */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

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
