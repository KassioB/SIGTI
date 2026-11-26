import { describe, it, expect } from 'vitest';
import {
  buildTimeline,
  computePeriod,
  computeSnapshot,
  computeTeam,
  localDateKey,
  median,
  normalizePriority,
  normalizeState,
  parseLocalDate,
  type TicketInput,
} from '../services/dashboardMetrics.js';

const NOW = new Date('2024-03-10T12:00:00Z');
const h = (hours: number) => new Date(NOW.getTime() - hours * 60 * 60 * 1000);

function ticket(overrides: Partial<TicketInput> = {}): TicketInput {
  return {
    id: Math.random().toString(36).slice(2),
    protocolo: 'T-1',
    titulo: 'Teste',
    solicitante: 'Fulano',
    prioridade: 'Média',
    status: 'backlog',
    isArchived: false,
    createdAt: h(10),
    updatedAt: h(10),
    history: [],
    ...overrides,
  };
}

describe('normalizeState / normalizePriority', () => {
  it('maps screen labels and codes to the same state', () => {
    expect(normalizeState('Para Fazer')).toBe('backlog');
    expect(normalizeState('pending')).toBe('in_progress');
    expect(normalizeState('Aguardando Cliente')).toBe('waiting');
    expect(normalizeState('todo')).toBe('waiting');
    expect(normalizeState('Arquivados')).toBe('done');
    expect(normalizeState('Desaquivados')).toBe('backlog');
    expect(normalizeState('qualquer')).toBeNull();
  });

  it('keeps Crítica and Alta apart and defaults to Média', () => {
    expect(normalizePriority('critica')).toBe('Crítica');
    expect(normalizePriority('Alta')).toBe('Alta');
    expect(normalizePriority(undefined)).toBe('Média');
  });
});

describe('buildTimeline', () => {
  it('uses the archive event as resolution date, not updatedAt', () => {
    const tl = buildTimeline(
      ticket({
        status: 'finalizado',
        isArchived: true,
        createdAt: h(10),
        updatedAt: h(1), // ex.: um comentário depois do arquivamento
        history: [
          { to: 'Em Andamento', date: h(9) },
          { to: 'Arquivados', date: h(6) },
        ],
      }),
      NOW,
    );
    expect(tl.state).toBe('done');
    expect(tl.firstResponseAt).toEqual(h(9));
    expect(tl.resolvedAt).toEqual(h(6));
  });

  it('pauses the SLA clock while waiting for the customer', () => {
    const tl = buildTimeline(
      ticket({
        status: 'pending',
        createdAt: h(10),
        history: [
          { to: 'Aguardando Cliente', date: h(8) },
          { to: 'Em Andamento', date: h(2) },
        ],
      }),
      NOW,
    );
    // 10h de vida − 6h aguardando = 4h contadas
    expect(tl.slaElapsedMs).toBe(4 * 60 * 60 * 1000);
  });

  it('records reopenings and clears the resolution', () => {
    const tl = buildTimeline(
      ticket({
        status: 'backlog',
        history: [
          { to: 'Arquivados', date: h(8) },
          { to: 'backlog', date: h(4) },
        ],
      }),
      NOW,
    );
    expect(tl.state).toBe('backlog');
    expect(tl.resolvedAt).toBeNull();
    expect(tl.reopenDates).toEqual([h(4)]);
  });

  it('records who answered first and who finished the ticket', () => {
    const tl = buildTimeline(
      ticket({
        status: 'finalizado',
        isArchived: true,
        history: [
          { to: 'Em Andamento', date: h(9), user: 'ana' },
          { to: 'Aguardando Cliente', date: h(8), user: 'bruno' },
          { to: 'Arquivados', date: h(6), user: 'bruno' },
        ],
      }),
      NOW,
    );
    expect(tl.firstResponseBy).toBe('ana');
    expect(tl.resolvedBy).toBe('bruno');
  });

  it('falls back to updatedAt when a finished ticket has no history', () => {
    const tl = buildTimeline(ticket({ status: 'finalizado', isArchived: true, updatedAt: h(3) }), NOW);
    expect(tl.resolvedAt).toEqual(h(3));
  });
});

describe('computeSnapshot', () => {
  it('counts only open tickets and flags SLA breaches per priority', () => {
    const snapshot = computeSnapshot(
      [
        ticket({ prioridade: 'Crítica', createdAt: h(5) }), // 5h > 4h → atrasado
        ticket({ prioridade: 'Baixa', createdAt: h(5) }),
        ticket({ prioridade: 'Alta', status: 'todo', createdAt: h(50), updatedAt: h(49) }),
        ticket({ isArchived: true, status: 'finalizado' }),
      ],
      NOW,
    );
    expect(snapshot.open).toBe(3);
    expect(snapshot.overdue).toBe(1);
    expect(snapshot.waitingCustomer).toBe(1);
    expect(snapshot.byPriority.find((p) => p.priority === 'Crítica')).toMatchObject({ open: 1, overdue: 1 });
    // A fila traz todos os abertos: o mais urgente primeiro e o que aguarda o cliente por último
    expect(snapshot.queue.map((t) => t.slaState)).toEqual(['overdue', 'on_track', 'paused']);
    expect(snapshot.queue[0]!.prioridade).toBe('Crítica');
  });
});

describe('computePeriod', () => {
  it('counts resolutions inside the period even for tickets created before it', () => {
    const start = parseLocalDate('2024-03-01', 0);
    const end = parseLocalDate('2024-03-10', 0, true);
    const period = computePeriod(
      [
        ticket({ createdAt: new Date('2024-02-20T10:00:00Z') , status: 'finalizado', isArchived: true,
          history: [{ to: 'Arquivados', date: new Date('2024-03-02T10:00:00Z') }] }),
        ticket({ createdAt: new Date('2024-03-05T10:00:00Z') }),
      ],
      { start, end, tzOffsetMinutes: 0 },
      NOW,
    );
    expect(period.current.created).toBe(1);
    expect(period.current.resolved).toBe(1);
    expect(period.series).toHaveLength(10);
    expect(period.series.find((d) => d.date === '2024-03-02')?.resolved).toBe(1);
    expect(period.previous.created).toBe(1);
  });
});

describe('computePeriod — detalhes', () => {
  it('tracks the open queue, SLA by priority, resolution times and arrival hours', () => {
    const start = parseLocalDate('2024-03-01', 0);
    const end = parseLocalDate('2024-03-10', 0, true);
    const period = computePeriod(
      [
        // Sábado, 02/03 às 9h, finalizado 3h depois: dentro do prazo de Alta (8h)
        ticket({
          prioridade: 'Alta',
          classificacao: 'Erro',
          status: 'finalizado',
          isArchived: true,
          createdAt: new Date('2024-03-02T09:00:00Z'),
          history: [{ to: 'Arquivados', date: new Date('2024-03-02T12:00:00Z') }],
        }),
        // Terça, 05/03 às 14h30, ainda em aberto
        ticket({ prioridade: 'Crítica', createdAt: new Date('2024-03-05T14:30:00Z') }),
      ],
      { start, end, tzOffsetMinutes: 0 },
      NOW,
    );
    const openOn = (date: string) => period.series.find((d) => d.date === date)?.open;
    expect(openOn('2024-03-01')).toBe(0);
    expect(openOn('2024-03-02')).toBe(0); // aberto e finalizado no mesmo dia
    expect(openOn('2024-03-05')).toBe(1);
    expect(period.slaByPriority.find((p) => p.priority === 'Alta')).toMatchObject({ resolved: 1, withinSla: 1, compliance: 100 });
    expect(period.resolutionDistribution.find((b) => b.label === 'Até 4 h')?.count).toBe(1);
    expect(period.heatmap[6]![9]).toBe(1);
    expect(period.heatmap[2]![14]).toBe(1);
    expect(period.byClassification).toEqual([
      { name: 'Erro', count: 1 },
      { name: 'Não informada', count: 1 },
    ]);
  });
});

describe('computeTeam', () => {
  it('credits first responses, resolutions, moves and comments to each person', () => {
    const start = parseLocalDate('2024-03-01', 0);
    const end = parseLocalDate('2024-03-10', 0, true);
    const team = computeTeam(
      [
        ticket({
          status: 'finalizado',
          isArchived: true,
          createdAt: new Date('2024-03-02T08:00:00Z'),
          history: [
            { to: 'Em Andamento', date: new Date('2024-03-02T09:00:00Z'), user: 'ana' },
            { to: 'Arquivados', date: new Date('2024-03-02T12:00:00Z'), user: 'bruno' },
          ],
          comments: [{ user: 'ana', date: new Date('2024-03-02T10:00:00Z') }],
        }),
      ],
      { start, end, tzOffsetMinutes: 0 },
      NOW,
      { ana: 'Ana Souza' },
    );
    expect(team).toEqual([
      { username: 'bruno', nome: 'bruno', firstResponses: 0, resolved: 1, firstResponseMedianHours: null, resolutionMedianHours: 4, moves: 1, comments: 0 },
      { username: 'ana', nome: 'Ana Souza', firstResponses: 1, resolved: 0, firstResponseMedianHours: 1, resolutionMedianHours: null, moves: 1, comments: 1 },
    ]);
  });
});

describe('helpers', () => {
  it('median handles even and odd lengths', () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });

  it('parses and formats dates in the user timezone', () => {
    // UTC−3 (getTimezoneOffset = 180): meia-noite local é 03:00 UTC
    expect(parseLocalDate('2024-03-01', 180).toISOString()).toBe('2024-03-01T03:00:00.000Z');
    expect(localDateKey(new Date('2024-03-02T01:00:00Z'), 180)).toBe('2024-03-01');
  });
});
