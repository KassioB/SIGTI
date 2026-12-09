import type { Request, Response } from 'express';
import type { Prisma } from '@prisma/client';
import prisma from '../lib/prisma.js';
import { logger } from '../lib/logger.js';
import { ticketSla } from '../services/dashboardMetrics.js';

export const createTicket = async (req: Request, res: Response) => {
  try {
    const {
      protocolo,
      solicitante,
      requesterId,
      departamento,
      categoryId,
      equipmentId,
      titulo,
      descricao,
      classificacao,
      prioridade
    } = req.body;

    // Check if protocol already exists
    const existing = await prisma.ticket.findUnique({
      where: { protocolo }
    });

    if (existing) {
      return res.status(400).json({ error: 'Já existe um chamado com este protocolo' });
    }

    const ticket = await prisma.ticket.create({
      data: {
        protocolo,
        solicitante,
        // Campos opcionais chegam vazios pelo FormData quando não foram escolhidos
        requesterId: requesterId || undefined,
        departamento,
        categoryId: categoryId || undefined,
        equipmentId: equipmentId || undefined,
        titulo,
        descricao,
        classificacao,
        prioridade,
        status: 'backlog',
        anexo: req.file
          ? req.file.path
            .replace(/\\/g, '/')
            .replace('archive/', '')
          : null,
      },
    });
    res.status(201).json(ticket);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao criar chamado');
    res.status(500).json({ error: 'Erro interno ao criar chamado. Verifique a conexão com o banco de dados.' });
  }
};

const TICKET_INCLUDE = {
  comments: { orderBy: { date: 'asc' } },
  history: { orderBy: { date: 'asc' } },
  category: true,
  equipment: true,
  requester: true,
} satisfies Prisma.TicketInclude;

type TicketWithRelations = Prisma.TicketGetPayload<{ include: typeof TICKET_INCLUDE }>;

/** Acrescenta o prazo (mesmo cálculo da fila do painel); chamados finalizados ficam com sla null. */
const withSla = (ticket: TicketWithRelations, now: Date) => ({ ...ticket, sla: ticketSla(ticket, now) });

export const getTickets = async (req: Request, res: Response) => {
  try {
    const archived = req.query.archived === 'true';
    const tickets = await prisma.ticket.findMany({
      where: {
        isArchived: archived,
      },
      include: TICKET_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    const now = new Date();
    res.json(tickets.map((ticket) => withSla(ticket, now)));
  } catch (error) {
    logger.error({ err: error }, 'Erro ao buscar chamados');
    res.status(500).json({ error: 'Erro ao buscar chamados' });
  }
};

export const getTicketById = async (req: Request, res: Response) => {
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: String(req.params.id) },
      include: TICKET_INCLUDE,
    });
    if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado' });
    res.json(withSla(ticket, new Date()));
  } catch (error) {
    logger.error({ err: error }, 'Erro ao buscar chamado');
    res.status(500).json({ error: 'Erro ao buscar chamado' });
  }
};

export const updateTicket = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { requesterId, ...fields } = req.body as {
      titulo?: string;
      descricao?: string;
      classificacao?: string;
      prioridade?: string;
      requesterId?: string;
      categoryId?: string | null;
      equipmentId?: string | null;
    };

    const current = await prisma.ticket.findUnique({ where: { id }, select: { isArchived: true } });
    if (!current) return res.status(404).json({ error: 'Chamado não encontrado' });
    if (current.isArchived) {
      return res.status(400).json({ error: 'Reabra o chamado antes de editar' });
    }

    const data: Prisma.TicketUncheckedUpdateInput = { ...fields };
    if (requesterId) {
      // Nome e setor do chamado acompanham o solicitante, como na abertura
      const requester = await prisma.requester.findUnique({ where: { id: requesterId } });
      if (!requester) return res.status(422).json({ error: 'Solicitante não encontrado' });
      data.requesterId = requester.id;
      data.solicitante = requester.nome;
      data.departamento = requester.setor;
    }

    const ticket = await prisma.ticket.update({ where: { id }, data, include: TICKET_INCLUDE });
    res.json(withSla(ticket, new Date()));
  } catch (error) {
    logger.error({ err: error }, 'Erro ao editar chamado');
    res.status(500).json({ error: 'Erro ao editar chamado' });
  }
};

export const updateTicketStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, history } = req.body;

    // Using transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.update({
        where: { id: id as string },
        data: { status: status as string },
      });

      if (history) {
        await tx.history.create({
          data: {
            from: history.from,
            to: history.to,
            user: history.user,
            date: history.date,
            ticketId: ticket.id
          }
        });
      }

      return ticket;
    });

    res.json(result);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao atualizar status');
    res.status(500).json({ error: 'Erro ao atualizar status e histórico' });
  }
};

export const archiveTicket = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params
    const { history } = req.body;

    const currentTicket = await prisma.ticket.findUnique({
      where: {
        id: String(id),
      },
    })

    if (!currentTicket) {
      return res.status(404).json({
        error: "Chamado não encontrado",
      })
    }

    const nextIsArchived = !currentTicket.isArchived;

    const ticket = await prisma.ticket.update({
      where: {
        id: String(id),
      },
      data: {
        isArchived: nextIsArchived,
        status: nextIsArchived ? 'finalizado' : 'backlog',
        history: {
          create: history,
        },
      },
    })

    return res.status(200).json(ticket)
  } catch (error) {
    logger.error({ err: error }, 'Erro ao arquivar chamado')

    return res.status(500).json({
      error: "Erro ao arquivar chamado",
    })
  }
}
export const deleteTicket = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.ticket.delete({
      where: { id: id as string },
    });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Erro ao deletar chamado' });
  }
};

export const addComment = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params
    const comment = req.body

    const ticket = await prisma.ticket.findUnique({
      where: {
        id: String(id),
      },
    })

    if (!ticket) {
      return res.status(404).json({
        error: "Chamado não encontrado",
      })
    }

    if (ticket.isArchived) {
      return res.status(400).json({
        error:
          "Não é possível comentar em um chamado arquivado",
      })
    }

    const updatedTicket = await prisma.ticket.update({
      where: {
        id: String(id),
      },
      data: {
        comments: {
          create: comment,
        },
      },
    })

    return res.status(200).json(updatedTicket)
  } catch (error) {
    logger.error({ err: error }, 'Erro ao adicionar comentário')

    return res.status(500).json({
      error: "Erro ao adicionar comentário",
    })
  }
}