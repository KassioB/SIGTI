import type { Request, Response } from 'express';
import prisma from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

export const createEquipment = async (req: Request, res: Response) => {
  try {
    const { nome, marcaModelo, unidade, setor } = req.body;
    const equipment = await prisma.equipment.create({
      data: { nome, marcaModelo, unidade, setor },
    });
    res.status(201).json(equipment);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao criar equipamento');
    res.status(500).json({ error: 'Erro ao criar equipamento' });
  }
};

/** Por padrão só os ativos (listas de escolha); com ?todos=true, todos, para a tela de cadastros. */
export const getEquipments = async (req: Request, res: Response) => {
  try {
    const equipments = await prisma.equipment.findMany({
      where: req.query.todos === 'true' ? {} : { ativo: true },
      orderBy: { nome: 'asc' },
      include: { _count: { select: { tickets: true } } },
    });
    res.json(equipments);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao buscar equipamentos');
    res.status(500).json({ error: 'Erro ao buscar equipamentos' });
  }
};

export const updateEquipment = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.equipment.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Equipamento não encontrado' });

    const equipment = await prisma.equipment.update({ where: { id }, data: req.body });
    res.json(equipment);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao atualizar equipamento');
    res.status(500).json({ error: 'Erro ao atualizar equipamento' });
  }
};
