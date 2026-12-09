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
/** overdue: prazo estourado · due_soon: menos de 25% restante · paused: aguardando o cliente */
type SlaState = 'overdue' | 'due_soon' | 'on_track' | 'paused';

interface HistoryEntry {
  to: string;
  date: Date;
  /** Quem fez a movimentação */
  user?: string | null;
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
  classificacao?: string | null;
  comments?: { user: string; date: Date }[];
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
  /** Quem tirou o chamado de "Para Fazer" pela primeira vez */
  firstResponseBy: string | null;
  resolvedAt: Date | null;
  /** Quem finalizou o chamado (na última vez, se foi reaberto) */
  resolvedBy: string | null;
  reopenDates: Date[];
  /** Mudanças de estado em ordem, para saber se o chamado estava aberto numa data */
  changes: { date: Date; state: State }[];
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
  let firstResponseBy: string | null = null;
  let resolvedAt: Date | null = null;
  let resolvedBy: string | null = null;
  const reopenDates: Date[] = [];
  const changes: { date: Date; state: State }[] = [];

  for (const event of events) {
    const next = normalizeState(event.to);
    if (!next || next === state) continue;

    if (state === 'waiting') waitingMs += event.date.getTime() - since.getTime();
    if (state === 'backlog' && !firstResponseAt) {
      firstResponseAt = event.date;
      firstResponseBy = event.user ?? null;
    }
    if (state === 'done') reopenDates.push(event.date);

    resolvedAt = next === 'done' ? event.date : null;
    resolvedBy = next === 'done' ? event.user ?? null : null;
    state = next;
    since = event.date;
    changes.push({ date: event.date, state });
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
      changes.push({ date: ticket.updatedAt, state });
    }
  } else {
    const current = normalizeState(ticket.status) ?? 'backlog';
    // Histórico incompleto: se o chamado está aguardando sem evento registrado, conta desde a última atualização
    if (current === 'waiting' && state !== 'waiting') since = ticket.updatedAt;
    const reopened = current === 'done' ? 'backlog' : current;
    // Reaberto sem evento no histórico: registra a reabertura na última atualização
    if (state === 'done') changes.push({ date: ticket.updatedAt, state: reopened });
    state = reopened;
    resolvedAt = null;
    resolvedBy = null;
  }

  const end = resolvedAt ?? now;
  if (!resolvedAt && state === 'waiting') waitingMs += now.getTime() - since.getTime();

  const priority = normalizePriority(ticket.prioridade);
  const slaElapsedMs = Math.max(0, end.getTime() - ticket.createdAt.getTime() - waitingMs);

  return {
    state,
    priority,
    firstResponseAt,
    firstResponseBy,
    resolvedAt,
    resolvedBy,
    reopenDates,
    changes,
    slaElapsedMs,
    slaTargetMs: SLA_HOURS[priority] * HOUR,
  };
}

/** Se o chamado estava em aberto no instante `at`. */
function wasOpenAt(ticket: TicketInput, tl: Timeline, at: Date): boolean {
  if (ticket.createdAt > at) return false;
  let state: State = 'backlog';
  for (const change of tl.changes) {
    if (change.date > at) break;
    state = change.state;
  }
  return state !== 'done';
}

function slaStateOf(tl: Timeline): SlaState {
  if (tl.slaElapsedMs > tl.slaTargetMs) return 'overdue';
  if (tl.state === 'waiting') return 'paused';
  if (tl.slaTargetMs - tl.slaElapsedMs <= tl.slaTargetMs * 0.25) return 'due_soon';
  return 'on_track';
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

/** Conta quantos valores caem em cada faixa; cada faixa vai do limite anterior (inclusive) ao seu (exclusive). */
function countInBuckets(values: number[], buckets: { label: string; max: number }[]) {
  return buckets.map((bucket, i) => {
    const min = i === 0 ? 0 : buckets[i - 1]!.max;
    return { label: bucket.label, count: values.filter((v) => v >= min && v < bucket.max).length };
  });
}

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

/** Idade dos chamados abertos, em dias */
const AGE_BUCKETS = [
  { label: 'Até 1 dia', max: 1 },
  { label: '1 a 3 dias', max: 3 },
  { label: '3 a 7 dias', max: 7 },
  { label: 'Mais de 7 dias', max: Infinity },
];

export function computeSnapshot(tickets: TicketInput[], now: Date) {
  const open = tickets
    .filter((t) => !t.isArchived)
    .map((t) => ({ ticket: t, tl: buildTimeline(t, now) }))
    .filter(({ tl }) => tl.state !== 'done');

  const openStates: OpenState[] = ['backlog', 'in_progress', 'waiting'];

  // Todos os abertos, do prazo mais apertado ao mais folgado; os que aguardam o cliente vão para o fim
  const queue = open
    .map(({ ticket, tl }) => ({
      id: ticket.id,
      protocolo: ticket.protocolo,
      titulo: ticket.titulo,
      solicitante: ticket.solicitante,
      prioridade: tl.priority,
      state: tl.state as OpenState,
      status: STATE_LABELS[tl.state],
      categoria: ticket.category?.descricao ?? null,
      createdAt: ticket.createdAt.toISOString(),
      ageHours: toHours(now.getTime() - ticket.createdAt.getTime())!,
      slaRemainingHours: toHours(tl.slaTargetMs - tl.slaElapsedMs)!,
      slaState: slaStateOf(tl),
    }))
    .sort(
      (a, b) =>
        Number(a.slaState === 'paused') - Number(b.slaState === 'paused') ||
        a.slaRemainingHours - b.slaRemainingHours,
    );

  return {
    open: open.length,
    overdue: queue.filter((t) => t.slaState === 'overdue').length,
    dueSoon: queue.filter((t) => t.slaState === 'due_soon').length,
    waitingCustomer: open.filter(({ tl }) => tl.state === 'waiting').length,
    unanswered: open.filter(({ tl }) => tl.state === 'backlog').length,
    byStatus: openStates.map((state) => ({
      state,
      label: STATE_LABELS[state],
      count: open.filter(({ tl }) => tl.state === state).length,
    })),
    byPriority: PRIORITIES.map((priority) => {
      const group = queue.filter((t) => t.prioridade === priority);
      return {
        priority,
        slaHours: SLA_HOURS[priority],
        open: group.length,
        overdue: group.filter((t) => t.slaState === 'overdue').length,
      };
    }),
    aging: countInBuckets(
      open.map(({ ticket }) => (now.getTime() - ticket.createdAt.getTime()) / DAY),
      AGE_BUCKETS,
    ),
    queue,
  };
}

/**
 * Prazo de um chamado em aberto, com o mesmo cálculo da fila do painel (pausa enquanto aguarda o cliente).
 * Devolve null quando o chamado já foi finalizado.
 */
export function ticketSla(ticket: TicketInput, now: Date) {
  const tl = buildTimeline(ticket, now);
  if (tl.state === 'done') return null;
  return {
    state: slaStateOf(tl),
    remainingHours: toHours(tl.slaTargetMs - tl.slaElapsedMs)!,
    targetHours: SLA_HOURS[tl.priority],
  };
}

// ─── Desempenho no período ───

/** Tempo da abertura à resolução, em horas */
const RESOLUTION_BUCKETS = [
  { label: 'Até 4 h', max: 4 },
  { label: '4 a 8 h', max: 8 },
  { label: '8 a 24 h', max: 24 },
  { label: '1 a 3 dias', max: 72 },
  { label: '3 a 7 dias', max: 168 },
  { label: 'Mais de 7 dias', max: Infinity },
];

type TicketTimeline = { ticket: TicketInput; tl: Timeline };

const resolutionMs = ({ ticket, tl }: TicketTimeline) => tl.resolvedAt!.getTime() - ticket.createdAt.getTime();
const isWithinSla = ({ tl }: TicketTimeline) => tl.slaElapsedMs <= tl.slaTargetMs;

function periodTotals(timelines: TicketTimeline[], start: Date, end: Date) {
  const created = timelines.filter(({ ticket }) => inRange(ticket.createdAt, start, end));
  const resolved = timelines.filter(({ tl }) => inRange(tl.resolvedAt, start, end));
  const responded = timelines.filter(({ tl }) => inRange(tl.firstResponseAt, start, end));

  const firstResponseMs = responded.map(({ ticket, tl }) => tl.firstResponseAt!.getTime() - ticket.createdAt.getTime());

  return {
    created: created.length,
    resolved: resolved.length,
    reopened: timelines.reduce((n, { tl }) => n + tl.reopenDates.filter((d) => inRange(d, start, end)).length, 0),
    resolutionMedianHours: toHours(median(resolved.map(resolutionMs))),
    firstResponseMedianHours: toHours(median(firstResponseMs)),
    slaCompliance: percent(resolved.filter(isWithinSla).length, resolved.length),
  };
}

function groupTop<T>(items: T[], keyOf: (item: T) => string | null, limit: number) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, limit);
}

const counted = <T>([name, group]: [string, T[]]) => ({ name, count: group.length });

export function computePeriod(tickets: TicketInput[], period: Period, now: Date) {
  const { start, end, tzOffsetMinutes } = period;
  const timelines = tickets.map((ticket) => ({ ticket, tl: buildTimeline(ticket, now) }));

  const lengthMs = end.getTime() - start.getTime();
  const previousEnd = new Date(start.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - lengthMs);

  // Série: diária até ~2 meses, semanal acima disso
  const days = Math.ceil(lengthMs / DAY);
  const bucketDays = days > 62 ? 7 : 1;
  const series: { date: string; created: number; resolved: number; open: number }[] = [];
  const bucketEnds: Date[] = [];
  const bucketIndex = new Map<string, number>();
  for (let t = start.getTime(), i = 0; t <= end.getTime(); t += DAY, i++) {
    const key = localDateKey(new Date(t), tzOffsetMinutes);
    const bucket = Math.floor(i / bucketDays);
    if (!series[bucket]) series[bucket] = { date: key, created: 0, resolved: 0, open: 0 };
    bucketEnds[bucket] = new Date(Math.min(t + DAY - 1, end.getTime(), now.getTime()));
    bucketIndex.set(key, bucket);
  }
  for (const { ticket, tl } of timelines) {
    const c = bucketIndex.get(localDateKey(ticket.createdAt, tzOffsetMinutes));
    if (inRange(ticket.createdAt, start, end) && c !== undefined) series[c]!.created++;
    const r = tl.resolvedAt ? bucketIndex.get(localDateKey(tl.resolvedAt, tzOffsetMinutes)) : undefined;
    if (inRange(tl.resolvedAt, start, end) && r !== undefined) series[r]!.resolved++;
  }
  // Tamanho da fila ao fim de cada dia (ou semana)
  series.forEach((point, b) => {
    point.open = timelines.filter(({ ticket, tl }) => wasOpenAt(ticket, tl, bucketEnds[b]!)).length;
  });

  const createdInPeriod = timelines.filter(({ ticket }) => inRange(ticket.createdAt, start, end));
  const resolvedInPeriod = timelines.filter(({ tl }) => inRange(tl.resolvedAt, start, end));

  // Chegadas por dia da semana (0 = domingo) e hora, no fuso do usuário
  const heatmap = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const { ticket } of createdInPeriod) {
    const local = new Date(ticket.createdAt.getTime() - tzOffsetMinutes * 60 * 1000);
    heatmap[local.getUTCDay()]![local.getUTCHours()]!++;
  }

  return {
    start: localDateKey(start, tzOffsetMinutes),
    end: localDateKey(end, tzOffsetMinutes),
    bucket: bucketDays === 7 ? 'week' : 'day',
    current: periodTotals(timelines, start, end),
    previous: periodTotals(timelines, previousStart, previousEnd),
    series,
    slaByPriority: PRIORITIES.map((priority) => {
      const group = resolvedInPeriod.filter(({ tl }) => tl.priority === priority);
      const withinSla = group.filter(isWithinSla).length;
      return {
        priority,
        targetHours: SLA_HOURS[priority],
        resolved: group.length,
        withinSla,
        compliance: percent(withinSla, group.length),
        resolutionMedianHours: toHours(median(group.map(resolutionMs))),
      };
    }),
    resolutionDistribution: countInBuckets(
      resolvedInPeriod.map((item) => resolutionMs(item) / HOUR),
      RESOLUTION_BUCKETS,
    ),
    heatmap,
    byCategory: groupTop(createdInPeriod, ({ ticket }) => ticket.category?.descricao ?? 'Sem categoria', 10).map(
      ([name, group]) => {
        const done = group.filter(({ tl }) => tl.resolvedAt);
        return {
          name,
          count: group.length,
          resolved: done.length,
          resolutionMedianHours: toHours(median(done.map(resolutionMs))),
          slaCompliance: percent(done.filter(isWithinSla).length, done.length),
        };
      },
    ),
    byClassification: groupTop(createdInPeriod, ({ ticket }) => ticket.classificacao || 'Não informada', 8).map(counted),
    topEquipment: groupTop(createdInPeriod, ({ ticket }) => ticket.equipment?.nome ?? null, 6).map(counted),
    byUnit: groupTop(createdInPeriod, ({ ticket }) => ticket.requester?.unidade ?? null, 6).map(counted),
    topRequesters: groupTop(createdInPeriod, ({ ticket }) => ticket.solicitante || null, 6).map(counted),
  };
}

// ─── Equipe no período ───

/**
 * Atividade de cada pessoa no período, a partir de quem moveu os cards no quadro e de quem comentou.
 * `names` traduz o usuário (username) para o nome de exibição.
 */
export function computeTeam(tickets: TicketInput[], period: Period, now: Date, names: Record<string, string> = {}) {
  const { start, end } = period;
  const stats = new Map<string, { firstResponseMs: number[]; resolutionMs: number[]; moves: number; comments: number }>();
  const of = (username: string) => {
    let entry = stats.get(username);
    if (!entry) {
      entry = { firstResponseMs: [], resolutionMs: [], moves: 0, comments: 0 };
      stats.set(username, entry);
    }
    return entry;
  };

  for (const ticket of tickets) {
    const tl = buildTimeline(ticket, now);
    for (const event of ticket.history) {
      if (event.user && inRange(event.date, start, end)) of(event.user).moves++;
    }
    for (const comment of ticket.comments ?? []) {
      if (inRange(comment.date, start, end)) of(comment.user).comments++;
    }
    if (tl.firstResponseBy && inRange(tl.firstResponseAt, start, end)) {
      of(tl.firstResponseBy).firstResponseMs.push(tl.firstResponseAt!.getTime() - ticket.createdAt.getTime());
    }
    if (tl.resolvedBy && inRange(tl.resolvedAt, start, end)) {
      of(tl.resolvedBy).resolutionMs.push(tl.resolvedAt!.getTime() - ticket.createdAt.getTime());
    }
  }

  return [...stats.entries()]
    .map(([username, s]) => ({
      username,
      nome: names[username] ?? username,
      firstResponses: s.firstResponseMs.length,
      resolved: s.resolutionMs.length,
      firstResponseMedianHours: toHours(median(s.firstResponseMs)),
      resolutionMedianHours: toHours(median(s.resolutionMs)),
      moves: s.moves,
      comments: s.comments,
    }))
    .sort((a, b) => b.resolved - a.resolved || b.firstResponses - a.firstResponses || b.moves - a.moves);
}
