import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { logger } from '../lib/logger.js';
import { validate } from '../middleware/validate.js';
import { dashboardQuerySchema } from '../schemas/dashboard.js';
import { computePeriod, computeSnapshot, computeTeam, parseLocalDate } from '../services/dashboardMetrics.js';

const router = Router();

const DEFAULT_PERIOD_DAYS = 30;

router.get('/summary', validate(dashboardQuerySchema, 'query'), async (req, res) => {
  try {
    const { startDate, endDate, tz } = req.query as { startDate?: string; endDate?: string; tz?: string };
    const tzOffsetMinutes = Number(tz ?? 0);
    const now = new Date();

    const end = endDate ? parseLocalDate(endDate, tzOffsetMinutes, true) : now;
    const start = startDate
      ? parseLocalDate(startDate, tzOffsetMinutes)
      : new Date(end.getTime() - DEFAULT_PERIOD_DAYS * 24 * 60 * 60 * 1000);
    const previousStart = new Date(start.getTime() - (end.getTime() - start.getTime()));

    // Chamados em aberto + qualquer chamado que tenha mudado desde o início do período anterior
    const [tickets, users] = await Promise.all([
      prisma.ticket.findMany({
        where: { OR: [{ isArchived: false }, { updatedAt: { gte: previousStart } }] },
        select: {
          id: true,
          protocolo: true,
          titulo: true,
          solicitante: true,
          prioridade: true,
          status: true,
          classificacao: true,
          isArchived: true,
          createdAt: true,
          updatedAt: true,
          history: { select: { to: true, date: true, user: true } },
          comments: { select: { user: true, date: true } },
          category: { select: { descricao: true } },
          equipment: { select: { nome: true } },
          requester: { select: { unidade: true } },
        },
      }),
      prisma.user.findMany({ select: { username: true, nome: true } }),
    ]);

    const range = { start, end, tzOffsetMinutes };
    res.json({
      snapshot: computeSnapshot(tickets, now),
      period: computePeriod(tickets, range, now),
      team: computeTeam(tickets, range, now, Object.fromEntries(users.map((u) => [u.username, u.nome]))),
    });
  } catch (error) {
    logger.error({ err: error }, 'Error fetching dashboard summary');
    res.status(500).json({ error: 'Failed to fetch dashboard summary' });
  }
});

export default router;
