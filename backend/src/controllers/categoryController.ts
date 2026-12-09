import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

export const createCategory = async (req: Request, res: Response) => {
  try {
    const { descricao } = req.body;
    const category = await prisma.category.create({
      data: { descricao },
    });
    res.status(201).json(category);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao criar categoria');
    res.status(500).json({ error: 'Erro ao criar categoria' });
  }
};

/** Por padrão só as ativas (listas de escolha); com ?todos=true, todas, para a tela de cadastros. */
export const getCategories = async (req: Request, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      where: req.query.todos === 'true' ? {} : { ativo: true },
      orderBy: { descricao: 'asc' },
      include: { _count: { select: { tickets: true } } },
    });
    res.json(categories);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao buscar categorias');
    res.status(500).json({ error: 'Erro ao buscar categorias' });
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Categoria não encontrada' });

    const category = await prisma.category.update({ where: { id }, data: req.body });
    res.json(category);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao atualizar categoria');
    res.status(500).json({ error: 'Erro ao atualizar categoria' });
  }
};
