import prisma from '../lib/prisma.js';

/**
 * Gera chamados de exemplo espalhados pelos últimos meses, com histórico realista
 * (andamento, espera pelo cliente, finalização e reabertura), para popular o dashboard.
 *
 * Execute com: npx tsx src/scripts/seedDemo.ts [quantidade=200] [dias=90]
 * Rodar de novo substitui os chamados de exemplo anteriores (protocolo "DEMO-").
 * Requer o seed base (categorias, equipamentos e solicitantes): npx prisma db seed
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const PRIORITIES = [
  { value: 'Crítica', weight: 1 },
  { value: 'Alta', weight: 3 },
  { value: 'Média', weight: 5 },
  { value: 'Baixa', weight: 3 },
];
const CLASSIFICATIONS = ['Erro', 'Dúvida', 'Solicitação', 'Configuração', 'Outros'];
const TECHNICIANS = ['kassio', 'admin', 'gestao'];
const COMMENTS = [
  'Verificando o problema com o usuário.',
  'Aguardando retorno do solicitante.',
  'Equipamento testado em bancada.',
  'Solicitado acesso remoto para análise.',
  'Problema resolvido, aguardando confirmação.',
  'Peça de reposição solicitada.',
];

// Gerador determinístico, para que o mesmo comando produza sempre os mesmos dados
let state = 20260501;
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

/** Horário comercial em dia útil: chamados se concentram de segunda a sexta, 8h–18h */
function businessMoment(drawDaysAgo: () => number, now: Date): Date {
  for (;;) {
    const d = new Date(now.getTime() - drawDaysAgo() * DAY);
    d.setHours(8 + Math.floor(random() * 10), Math.floor(random() * 60), 0, 0);
    // Fim de semana ou horário que ainda não chegou: sorteia de novo
    if (d.getDay() !== 0 && d.getDay() !== 6 && d <= now) return d;
  }
}

const RESOLUTION_HOURS: Record<string, number> = { 'Crítica': 3, 'Alta': 8, 'Média': 20, 'Baixa': 48 };

async function main() {
  const count = Number(process.argv[2] ?? 200);
  const days = Number(process.argv[3] ?? 90);
  const now = new Date();

  const [categories, equipments, requesters] = await Promise.all([
    prisma.category.findMany(),
    prisma.equipment.findMany(),
    prisma.requester.findMany(),
  ]);
  if (!categories.length || !requesters.length) {
    console.error('❌ Rode o seed base antes: npx prisma db seed');
    process.exit(1);
  }

  const removed = await prisma.ticket.deleteMany({ where: { protocolo: { startsWith: 'DEMO-' } } });
  if (removed.count) console.log(`🧹 ${removed.count} chamados de exemplo anteriores removidos`);

  // Algumas categorias aparecem bem mais que outras, como na vida real
  const hotCategories = categories.slice(0, Math.max(3, Math.floor(categories.length / 4)));

  for (let i = 0; i < count; i++) {
    // Mais chamados recentes que antigos (volume crescente ao longo do tempo)
    const createdAt = businessMoment(() => days * (1 - Math.sqrt(random())), now);

    const priority = weighted(PRIORITIES).value;
    const category = random() < 0.5 ? pick(hotCategories) : pick(categories);
    const requester = pick(requesters);
    const equipment = equipments.length && random() < 0.6 ? pick(equipments) : null;
    const technician = pick(TECHNICIANS);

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
      if (status === 'pending' && random() < 0.97 && move('Desarquivados', 'Arquivados', 'finalizado', hoursUpTo(typical))) {
        isArchived = true;
        // Uma pequena parte é reaberta
        if (random() < 0.06 && move('Arquivados', 'Desaquivados', 'backlog', hoursUpTo(48))) {
          isArchived = false;
          if (move('Para Fazer', 'Em Andamento', 'pending', hoursUpTo(4)) && random() < 0.7) {
            if (move('Desarquivados', 'Arquivados', 'finalizado', hoursUpTo(typical))) isArchived = true;
          }
        }
      }
    }

    await prisma.ticket.create({
      data: {
        protocolo: `DEMO-${String(i + 1).padStart(4, '0')}`,
        solicitante: requester.nome,
        requesterId: requester.id,
        departamento: requester.setor,
        categoryId: category.id,
        equipmentId: equipment?.id ?? null,
        titulo: category.descricao,
        descricao: `${category.descricao} — relatado por ${requester.nome} (${requester.unidade}).`,
        classificacao: pick(CLASSIFICATIONS),
        prioridade: priority,
        status,
        isArchived,
        createdAt,
        history: { create: history },
        comments: { create: comments },
      },
    });
  }

  // Os chamados do seed base nascem todos no mesmo instante; espalha-os pelas últimas duas semanas
  const baseTickets = await prisma.ticket.findMany({ where: { protocolo: { startsWith: 'TICKET-' } }, select: { id: true } });
  for (const ticket of baseTickets) {
    await prisma.ticket.update({ where: { id: ticket.id }, data: { createdAt: businessMoment(() => random() * 14, now) } });
  }

  const [open, archived] = await Promise.all([
    prisma.ticket.count({ where: { protocolo: { startsWith: 'DEMO-' }, isArchived: false } }),
    prisma.ticket.count({ where: { protocolo: { startsWith: 'DEMO-' }, isArchived: true } }),
  ]);
  console.log(`✅ ${count} chamados de exemplo criados nos últimos ${days} dias (${open} abertos, ${archived} finalizados)`);
}

main()
  .catch((error) => {
    console.error('❌ Erro ao gerar chamados de exemplo:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
