import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import prisma from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

/**
 * Chamados de exemplo (protocolo "DEMO-") espalhados pelos últimos meses, com histórico realista
 * (andamento, espera pelo cliente, finalização e reabertura), para a demonstração e o dashboard.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const DEMO_PREFIX = 'DEMO-';
/** Depois disso os dados "envelhecem" (a fila atrasa, os últimos dias ficam vazios) e são gerados de novo */
const STALE_AFTER = 6 * HOUR;
const CHECK_EVERY = HOUR;

export const isDemoEnabled = () => process.env.DEMO_LOGIN === 'true';

// Contas usadas pelos botões de demonstração da tela de login
export const DEMO_ACCOUNTS = {
  ADMIN: { username: 'demo.admin', nome: 'Administrador (demo)' },
  GESTAO: { username: 'demo.usuario', nome: 'Usuário comum (demo)' },
} as const;

const PRIORITIES = [
  { value: 'Crítica', weight: 1 },
  { value: 'Alta', weight: 3 },
  { value: 'Média', weight: 5 },
  { value: 'Baixa', weight: 3 },
];
// Tempo típico até finalizar: bem abaixo do prazo do SLA (4/8/24/72 h), para a maioria cumprir o prazo
const RESOLUTION_HOURS: Record<string, number> = { 'Crítica': 1.5, 'Alta': 3, 'Média': 9, 'Baixa': 28 };
const CLASSIFICATIONS = ['Erro', 'Dúvida', 'Solicitação', 'Configuração', 'Outros'];
// Técnicos fictícios que atendem os chamados de exemplo; a senha é aleatória, ninguém entra com eles
const TECHNICIANS = [
  { username: 'ana.souza', nome: 'Ana Souza' },
  { username: 'bruno.lima', nome: 'Bruno Lima' },
  { username: 'carla.mendes', nome: 'Carla Mendes' },
];
const COMMENTS = [
  'Verificando o problema com o usuário.',
  'Aguardando retorno do solicitante.',
  'Equipamento testado em bancada.',
  'Solicitado acesso remoto para análise.',
  'Problema resolvido, aguardando confirmação.',
  'Peça de reposição solicitada.',
];

/** Gerador determinístico: a mesma chamada produz sempre os mesmos dados, relativos ao "agora" */
function createRandom(seed: number) {
  let state = seed;
  const random = () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)]!;
  const weighted = <T extends { weight: number }>(items: T[]) => {
    let roll = random() * items.reduce((n, i) => n + i.weight, 0);
    return items.find((i) => (roll -= i.weight) < 0) ?? items[0]!;
  };
  /** Duração com cauda longa: a maioria é rápida, alguns demoram bastante */
  const hoursUpTo = (typical: number) => -Math.log(1 - random()) * typical;
  return { random, pick, weighted, hoursUpTo };
}

/** Horário comercial em dia útil: chamados se concentram de segunda a sexta, 8h–18h */
function businessMoment(random: () => number, drawDaysAgo: () => number, now: Date): Date {
  for (;;) {
    const d = new Date(now.getTime() - drawDaysAgo() * DAY);
    d.setHours(8 + Math.floor(random() * 10), Math.floor(random() * 60), 0, 0);
    // Fim de semana ou horário que ainda não chegou: sorteia de novo
    if (d.getDay() !== 0 && d.getDay() !== 6 && d <= now) return d;
  }
}

/** Substitui os chamados de exemplo por novos, terminando em `now`. Requer o seed base (categorias e solicitantes). */
export async function generateDemoData({ count = 200, days = 90, now = new Date() } = {}) {
  const [categories, equipments, requesters] = await Promise.all([
    prisma.category.findMany(),
    prisma.equipment.findMany(),
    prisma.requester.findMany(),
  ]);
  if (!categories.length || !requesters.length) {
    throw new Error('Faltam categorias e solicitantes: rode o seed base antes (npx prisma db seed)');
  }

  for (const tech of TECHNICIANS) {
    await prisma.user.upsert({
      where: { username: tech.username },
      update: {},
      create: { ...tech, setor: 'GESTAO', password: await bcrypt.hash(randomBytes(32).toString('hex'), 10) },
    });
  }

  const { random, pick, weighted, hoursUpTo } = createRandom(20260501);
  // Algumas categorias aparecem bem mais que outras, como na vida real
  const hotCategories = categories.slice(0, Math.max(3, Math.floor(categories.length / 4)));

  const tickets = Array.from({ length: count }, (_, i) => {
    // Mais chamados recentes que antigos (volume crescente ao longo do tempo)
    const createdAt = businessMoment(random, () => days * (1 - Math.sqrt(random())), now);

    const priority = weighted(PRIORITIES).value;
    const category = random() < 0.5 ? pick(hotCategories) : pick(categories);
    const requester = pick(requesters);
    const equipment = equipments.length && random() < 0.6 ? pick(equipments) : null;
    const technician = pick(TECHNICIANS).username;

    const history: { from: string; to: string; user: string; date: Date }[] = [];
    const comments: { user: string; message: string; date: Date }[] = [];
    let status = 'backlog';
    let isArchived = false;
    let t = createdAt.getTime();

    const move = (from: string, to: string, nextStatus: string, afterHours: number) => {
      const next = t + afterHours * HOUR;
      if (next > now.getTime()) return false;
      t = next;
      history.push({ from, to, user: technician, date: new Date(t) });
      status = nextStatus;
      return true;
    };
    const comment = () => {
      if (random() < 0.5) comments.push({ user: technician, message: pick(COMMENTS), date: new Date(t + 10 * 60 * 1000) });
    };

    const typical = RESOLUTION_HOURS[priority]!;

    // Primeira resposta: críticos são pegos rápido, baixos podem esperar
    if (move('Para Fazer', 'Em Andamento', 'pending', hoursUpTo(typical / 4))) {
      comment();
      if (random() < 0.3 && move('Em Andamento', 'Aguardando Cliente', 'todo', hoursUpTo(typical / 2))) {
        comment();
        if (random() < 0.95) move('Aguardando Cliente', 'Em Andamento', 'pending', hoursUpTo(24));
      }
      // Quase tudo é finalizado; o que fica aberto é, em geral, recente (o tempo ainda não chegou)
      if (status === 'pending' && random() < 0.99 && move('Desarquivados', 'Arquivados', 'finalizado', hoursUpTo(typical))) {
        isArchived = true;
        // Uma pequena parte é reaberta
        if (random() < 0.06 && move('Arquivados', 'Desaquivados', 'backlog', hoursUpTo(48))) {
          isArchived = false;
          if (move('Para Fazer', 'Em Andamento', 'pending', hoursUpTo(4)) && random() < 0.9) {
            if (move('Desarquivados', 'Arquivados', 'finalizado', hoursUpTo(typical))) isArchived = true;
          }
        }
      }
    }

    return {
      protocolo: `${DEMO_PREFIX}${String(i + 1).padStart(4, '0')}`,
      solicitante: requester.nome,
      requesterId: requester.id,
      departamento: requester.setor,
      categoryId: category.id,
      equipmentId: equipment ? equipment.id : null,
      titulo: category.descricao,
      descricao: `${category.descricao} — relatado por ${requester.nome} (${requester.unidade}).`,
      classificacao: pick(CLASSIFICATIONS),
      prioridade: priority,
      status,
      isArchived,
      createdAt,
      history: { create: history },
      comments: { create: comments },
    };
  });

  // Os chamados do seed base ficam em "Para Fazer": viram os recém-chegados das últimas horas
  const baseTickets = await prisma.ticket.findMany({ where: { protocolo: { startsWith: 'TICKET-' } }, select: { id: true } });
  const baseDates = baseTickets.map((ticket) => ({ id: ticket.id, createdAt: new Date(now.getTime() - random() * 6 * HOUR) }));

  // Numa transação só: quem estiver usando a demonstração vê os dados antigos ou os novos, nunca a metade
  await prisma.$transaction(
    async (tx) => {
      await tx.ticket.deleteMany({ where: { protocolo: { startsWith: DEMO_PREFIX } } });
      for (const data of tickets) await tx.ticket.create({ data });
      for (const { id, createdAt } of baseDates) await tx.ticket.update({ where: { id }, data: { createdAt } });
    },
    { maxWait: 10_000, timeout: 120_000 },
  );

  const open = tickets.filter((t) => !t.isArchived).length;
  return { created: tickets.length, open, archived: tickets.length - open, days };
}

/** Gera os dados de novo se os atuais tiverem mais de 6 horas (ou se ainda não existirem). */
export async function refreshDemoDataIfStale(now = new Date()) {
  // Os chamados de exemplo só são gravados pelo gerador: o menor updatedAt é o momento da última geração
  const { _min } = await prisma.ticket.aggregate({
    where: { protocolo: { startsWith: DEMO_PREFIX } },
    _min: { updatedAt: true },
  });
  const generatedAt = _min.updatedAt;
  if (generatedAt && now.getTime() - generatedAt.getTime() < STALE_AFTER) return null;
  return generateDemoData({ now });
}

/** Mantém a demonstração sempre com cara de "hoje": confere ao iniciar e de hora em hora. */
export function keepDemoDataFresh() {
  let running = false;
  const check = async () => {
    if (running) return;
    running = true;
    try {
      const result = await refreshDemoDataIfStale();
      if (result) logger.info(result, 'Dados de demonstração renovados');
    } catch (err) {
      logger.error({ err }, 'Falha ao renovar os dados de demonstração');
    } finally {
      running = false;
    }
  };
  void check();
  setInterval(() => void check(), CHECK_EVERY).unref();
}
