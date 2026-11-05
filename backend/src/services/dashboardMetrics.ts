/**
 * Cálculo dos indicadores do dashboard.
 *
 * Ciclo de vida de um chamado:
 *   backlog ("Para Fazer") → in_progress ("Em Andamento") ⇄ waiting ("Aguardando Cliente")
 *   e é finalizado quando arquivado (status "finalizado"). Desarquivar reabre o chamado.
 *
 * O histórico grava rótulos de tela ("Para Fazer", "Arquivados"...) ou códigos ("backlog"),
 * então tudo passa por normalizeState antes de ser usado.
 */

type State = 'backlog' | 'in_progress' | 'waiting' | 'done';
type OpenState = Exclude<State, 'done'>;
type Priority = 'Crítica' | 'Alta' | 'Média' | 'Baixa';

interface HistoryEntry {
  to: string;
  date: Date;
}

export interface TicketInput {
  id: string;
  protocolo: string;
  titulo: string;
  solicitante: string;
  prioridade: string;
  status: string;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
  history: HistoryEntry[];
  category?: { descricao: string } | null;
  equipment?: { nome: string } | null;
  requester?: { unidade: string } | null;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Prazo de resolução por prioridade, em horas corridas (pausado enquanto aguarda o cliente). */
const SLA_HOURS: Record<Priority, number> = {
  'Crítica': 4,
  'Alta': 8,
  'Média': 24,
  'Baixa': 72,
};

const PRIORITIES: Priority[] = ['Crítica', 'Alta', 'Média', 'Baixa'];

const STATE_LABELS: Record<State, string> = {
  backlog: 'Para Fazer',
  in_progress: 'Em Andamento',
  waiting: 'Aguardando Cliente',
  done: 'Finalizado',
};

const STATE_ALIASES: Record<string, State> = {
  'backlog': 'backlog',
  'para fazer': 'backlog',
  'desarquivados': 'backlog',
  'desaquivados': 'backlog',
  'pending': 'in_progress',
  'em andamento': 'in_progress',
  'todo': 'waiting',
  'aguardando cliente': 'waiting',
  'finalizado': 'done',
  'arquivado': 'done',
  'arquivados': 'done',
};

export function normalizeState(value: string | null | undefined): State | null {
  if (!value) return null;
  return STATE_ALIASES[value.trim().toLowerCase()] ?? null;
}

export function normalizePriority(value: string | null | undefined): Priority {
  const v = (value ?? '').trim().toLowerCase();
  if (v === 'crítica' || v === 'critica' || v === 'alta_critica') return 'Crítica';
  if (v === 'alta') return 'Alta';
  if (v === 'baixa') return 'Baixa';
  return 'Média';
}

interface Timeline {
  state: State;
  priority: Priority;
  firstResponseAt: Date | null;
  resolvedAt: Date | null;
  reopenDates: Date[];
  /** Tempo contado no SLA (exclui períodos em "Aguardando Cliente"), até a resolução ou `now`. */
  slaElapsedMs: number;
  slaTargetMs: number;
}

/** Reconstrói a linha do tempo de um chamado a partir do histórico. */
export function buildTimeline(ticket: TicketInput, now: Date): Timeline {
  const events = [...ticket.history].sort((a, b) => a.date.getTime() - b.date.getTime());

  let state: State = 'backlog';
  let since = ticket.createdAt;
  let waitingMs = 0;
  let firstResponseAt: Date | null = null;
  let resolvedAt: Date | null = null;
  const reopenDates: Date[] = [];

  for (const event of events) {
    const next = normalizeState(event.to);
    if (!next || next === state) continue;

    if (state === 'waiting') waitingMs += event.date.getTime() - since.getTime();
    if (state === 'backlog' && !firstResponseAt) firstResponseAt = event.date;
    if (state === 'done') reopenDates.push(event.date);

    resolvedAt = next === 'done' ? event.date : null;
    state = next;
    since = event.date;
  }

  // O status gravado no chamado é a fonte da verdade sobre o estado atual
  const isDone = ticket.isArchived || normalizeState(ticket.status) === 'done';
  if (isDone) {
    if (state !== 'done') {
      // Finalizado sem evento correspondente no histórico: usa a última atualização
      if (state === 'waiting') waitingMs += ticket.updatedAt.getTime() - since.getTime();
      resolvedAt = ticket.updatedAt;
      firstResponseAt ??= ticket.updatedAt;
      state = 'done';
    }
  } else {
    const current = normalizeState(ticket.status) ?? 'backlog';
    // Histórico incompleto: se o chamado está aguardando sem evento registrado, conta desde a última atualização
    if (current === 'waiting' && state !== 'waiting') since = ticket.updatedAt;
    state = current === 'done' ? 'backlog' : current;
    resolvedAt = null;
  }

  const end = resolvedAt ?? now;
  if (!resolvedAt && state === 'waiting') waitingMs += now.getTime() - since.getTime();

  const priority = normalizePriority(ticket.prioridade);
  const slaElapsedMs = Math.max(0, end.getTime() - ticket.createdAt.getTime() - waitingMs);

  return {
    state,
    priority,
    firstResponseAt,
    resolvedAt,
    reopenDates,
    slaElapsedMs,
    slaTargetMs: SLA_HOURS[priority] * HOUR,
  };
}

// ─── Utilidades ───

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

const toHours = (ms: number | null) => (ms === null ? null : Math.round((ms / HOUR) * 10) / 10);
const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : null);
const inRange = (d: Date | null, start: Date, end: Date) => !!d && d >= start && d <= end;

interface Period {
  start: Date;
  end: Date;
  /** Diferença em minutos entre UTC e o horário do usuário (Date#getTimezoneOffset). */
  tzOffsetMinutes: number;
}

/** "YYYY-MM-DD" no fuso do usuário. */
export function localDateKey(date: Date, tzOffsetMinutes: number): string {
  return new Date(date.getTime() - tzOffsetMinutes * 60 * 1000).toISOString().slice(0, 10);
}

/** Converte "YYYY-MM-DD" (fuso do usuário) no instante UTC de início ou fim do dia. */
export function parseLocalDate(value: string, tzOffsetMinutes: number, endOfDay = false): Date {
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  const utc = endOfDay ? Date.UTC(y, m - 1, d, 23, 59, 59, 999) : Date.UTC(y, m - 1, d);
  return new Date(utc + tzOffsetMinutes * 60 * 1000);
}

// ─── Situação atual (independe do período) ───

const AGE_BUCKETS = [
  { label: 'Até 1 dia', maxDays: 1 },
  { label: '1 a 3 dias', maxDays: 3 },
  { label: '3 a 7 dias', maxDays: 7 },
  { label: 'Mais de 7 dias', maxDays: Infinity },
];

export function computeSnapshot(tickets: TicketInput[], now: Date) {
  const open = tickets
    .filter((t) => !t.isArchived)
    .map((t) => ({ ticket: t, tl: buildTimeline(t, now) }))
    .filter(({ tl }) => tl.state !== 'done');

  const isOverdue = (tl: Timeline) => tl.slaElapsedMs > tl.slaTargetMs;
  const isDueSoon = (tl: Timeline) =>
    !isOverdue(tl) && tl.state !== 'waiting' && tl.slaTargetMs - tl.slaElapsedMs <= tl.slaTargetMs * 0.25;

  const openStates: OpenState[] = ['backlog', 'in_progress', 'waiting'];

  const attention = open
    .filter(({ tl }) => tl.state !== 'waiting')
    .sort((a, b) => (a.tl.slaTargetMs - a.tl.slaElapsedMs) - (b.tl.slaTargetMs - b.tl.slaElapsedMs))
    .slice(0, 8)
    .map(({ ticket, tl }) => ({
      id: ticket.id,
      protocolo: ticket.protocolo,
      titulo: ticket.titulo,
      solicitante: ticket.solicitante,
      prioridade: tl.priority,
      status: STATE_LABELS[tl.state],
      slaRemainingHours: toHours(tl.slaTargetMs - tl.slaElapsedMs)!,
    }));

  return {
    open: open.length,
    overdue: open.filter(({ tl }) => isOverdue(tl)).length,
    dueSoon: open.filter(({ tl }) => isDueSoon(tl)).length,
    waitingCustomer: open.filter(({ tl }) => tl.state === 'waiting').length,
    unanswered: open.filter(({ tl }) => tl.state === 'backlog').length,
    byStatus: openStates.map((state) => ({
      state,
      label: STATE_LABELS[state],
      count: open.filter(({ tl }) => tl.state === state).length,
    })),
    byPriority: PRIORITIES.map((priority) => {
      const group = open.filter(({ tl }) => tl.priority === priority);
      return {
        priority,
        slaHours: SLA_HOURS[priority],
        open: group.length,
        overdue: group.filter(({ tl }) => isOverdue(tl)).length,
      };
    }),
    aging: AGE_BUCKETS.map((bucket, i) => {
      const minDays = i === 0 ? 0 : AGE_BUCKETS[i - 1]!.maxDays;
      return {
        label: bucket.label,
        count: open.filter(({ ticket }) => {
          const ageDays = (now.getTime() - ticket.createdAt.getTime()) / DAY;
          return ageDays >= minDays && ageDays < bucket.maxDays;
        }).length,
      };
    }),
    attention,
  };
}

// ─── Desempenho no período ───

function periodTotals(timelines: { ticket: TicketInput; tl: Timeline }[], start: Date, end: Date) {
  const created = timelines.filter(({ ticket }) => inRange(ticket.createdAt, start, end));
  const resolved = timelines.filter(({ tl }) => inRange(tl.resolvedAt, start, end));
  const responded = timelines.filter(({ tl }) => inRange(tl.firstResponseAt, start, end));

  const resolutionMs = resolved.map(({ ticket, tl }) => tl.resolvedAt!.getTime() - ticket.createdAt.getTime());
  const firstResponseMs = responded.map(({ ticket, tl }) => tl.firstResponseAt!.getTime() - ticket.createdAt.getTime());
  const withinSla = resolved.filter(({ tl }) => tl.slaElapsedMs <= tl.slaTargetMs).length;

  return {
    created: created.length,
    resolved: resolved.length,
    reopened: timelines.reduce((n, { tl }) => n + tl.reopenDates.filter((d) => inRange(d, start, end)).length, 0),
    resolutionMedianHours: toHours(median(resolutionMs)),
    firstResponseMedianHours: toHours(median(firstResponseMs)),
    slaCompliance: percent(withinSla, resolved.length),
  };
}

function groupTop<T>(items: T[], keyOf: (item: T) => string | null, limit: number) {
  const counts = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    if (!key) continue;
    counts.set(key, [...(counts.get(key) ?? []), item]);
  }
  return [...counts.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, limit);
}

export function computePeriod(tickets: TicketInput[], period: Period, now: Date) {
  const { start, end, tzOffsetMinutes } = period;
  const timelines = tickets.map((ticket) => ({ ticket, tl: buildTimeline(ticket, now) }));

  const lengthMs = end.getTime() - start.getTime();
  const previousEnd = new Date(start.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - lengthMs);

  // Série: diária até ~2 meses, semanal acima disso
  const days = Math.ceil(lengthMs / DAY);
  const bucketDays = days > 62 ? 7 : 1;
  const series: { date: string; created: number; resolved: number }[] = [];
  const bucketIndex = new Map<string, number>();
  for (let t = start.getTime(), i = 0; t <= end.getTime(); t += DAY, i++) {
    const key = localDateKey(new Date(t), tzOffsetMinutes);
    const bucket = Math.floor(i / bucketDays);
    if (!series[bucket]) series[bucket] = { date: key, created: 0, resolved: 0 };
    bucketIndex.set(key, bucket);
  }
  for (const { ticket, tl } of timelines) {
    const c = bucketIndex.get(localDateKey(ticket.createdAt, tzOffsetMinutes));
    if (inRange(ticket.createdAt, start, end) && c !== undefined) series[c]!.created++;
    const r = tl.resolvedAt ? bucketIndex.get(localDateKey(tl.resolvedAt, tzOffsetMinutes)) : undefined;
    if (inRange(tl.resolvedAt, start, end) && r !== undefined) series[r]!.resolved++;
  }

  const createdInPeriod = timelines.filter(({ ticket }) => inRange(ticket.createdAt, start, end));

  const byCategory = groupTop(createdInPeriod, ({ ticket }) => ticket.category?.descricao ?? 'Sem categoria', 8).map(
    ([name, group]) => {
      const done = group.filter(({ tl }) => tl.resolvedAt);
      return {
        name,
        count: group.length,
        resolved: done.length,
        resolutionMedianHours: toHours(
          median(done.map(({ ticket, tl }) => tl.resolvedAt!.getTime() - ticket.createdAt.getTime())),
        ),
      };
    },
  );

  return {
    start: localDateKey(start, tzOffsetMinutes),
    end: localDateKey(end, tzOffsetMinutes),
    bucket: bucketDays === 7 ? 'week' : 'day',
    current: periodTotals(timelines, start, end),
    previous: periodTotals(timelines, previousStart, previousEnd),
    series,
    byCategory,
    topEquipment: groupTop(createdInPeriod, ({ ticket }) => ticket.equipment?.nome ?? null, 5).map(([name, g]) => ({
      name,
      count: g.length,
    })),
    byUnit: groupTop(createdInPeriod, ({ ticket }) => ticket.requester?.unidade ?? null, 6).map(([name, g]) => ({
      name,
      count: g.length,
    })),
  };
}
