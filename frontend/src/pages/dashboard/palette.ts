import type { OpenState } from '../../services/dashboard';

// Cores dos gráficos do painel. Os pares e as rampas foram validados para daltonismo;
// rótulos e números usam sempre as cores de texto, nunca a cor da série.

export const CREATED_RESOLVED_LINES = [
  { key: 'created', label: 'Abertos', color: '#4f46c8' },
  { key: 'resolved', label: 'Finalizados', color: '#22b8a7' },
] as const;

export const OPEN_LINE = [{ key: 'open', label: 'Em aberto', color: '#4f46c8' }] as const;

/** Mesmas cores dos status dos chamados (tokens em src/index.css): fila neutra, andamento índigo, espera âmbar */
export const STATE_COLORS: Record<OpenState, string> = {
  backlog: '#9d9db0',
  in_progress: '#4f46c8',
  waiting: '#eda100',
};

/** Rampa sequencial de um só tom: mais escuro = mais (ou mais antigo) */
export const SEQUENTIAL_RAMP = ['#e6e4fb', '#c9c5f3', '#9d96e8', '#7066e2', '#3f379f'];

/** Idade dos chamados: os 4 tons mais fortes da rampa */
export const AGING_RAMP = SEQUENTIAL_RAMP.slice(1);

/** Célula vazia do mapa de calor */
export const EMPTY_CELL = '#f1f1f6';

export const PRIMARY = '#4f46c8';
