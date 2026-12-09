import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

export const createRequester = async (req: Request, res: Response) => {
  try {
    const { nome, cargo, unidade, setor } = req.body;

    const requester = await prisma.requester.create({
      data: {
        nome,
        cargo,
        unidade,
        setor,
      },
    });

    res.status(201).json(requester);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao criar solicitante');
    res.status(500).json({ error: 'Erro ao criar solicitante' });
  }
};

/** Por padrão só os ativos (listas de escolha); com ?todos=true, todos, para a tela de cadastros. */
export const getRequesters = async (req: Request, res: Response) => {
  try {
    const requesters = await prisma.requester.findMany({
      where: req.query.todos === 'true' ? {} : { ativo: true },
      orderBy: { nome: 'asc' },
      include: { _count: { select: { tickets: true } } },
    });
    res.json(requesters);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao buscar solicitantes');
    res.status(500).json({ error: 'Erro ao buscar solicitantes' });
  }
};

export const updateRequester = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.requester.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Solicitante não encontrado' });

    const requester = await prisma.requester.update({ where: { id }, data: req.body });
    res.json(requester);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao atualizar solicitante');
    res.status(500).json({ error: 'Erro ao atualizar solicitante' });
  }
};
