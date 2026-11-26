import prisma from '../lib/prisma.js';
import { generateDemoData } from '../services/demoData.js';

/**
 * Gera chamados de exemplo espalhados pelos últimos meses, com histórico realista, para popular o dashboard.
 *
 * Execute com: npx tsx src/scripts/seedDemo.ts [quantidade=200] [dias=90]
 * Rodar de novo substitui os chamados de exemplo anteriores (protocolo "DEMO-").
 * Requer o seed base (categorias, equipamentos e solicitantes): npx prisma db seed
 * Com DEMO_LOGIN=true o servidor já faz isso sozinho quando os dados passam de 6 horas.
 */

const count = Number(process.argv[2] ?? 200);
const days = Number(process.argv[3] ?? 90);

generateDemoData({ count, days })
  .then(({ created, open, archived }) => {
    console.log(`✅ ${created} chamados de exemplo criados nos últimos ${days} dias (${open} abertos, ${archived} finalizados)`);
  })
  .catch((error) => {
    console.error('❌ Erro ao gerar chamados de exemplo:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
