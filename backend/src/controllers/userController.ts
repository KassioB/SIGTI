import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../lib/prisma.js';
import { logger } from '../lib/logger.js';
import { canManageUser, PROTECTED_ACCOUNT_MESSAGE } from '../services/accountProtection.js';

/**
 * GET /api/users
 * Lista usuários, com busca opcional por nome.
 */
export const listUsers = async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        nome: true,
        email: true,
        departamento: true,
        cargo: true,
        setor: true,
        ativo: true,
        createdAt: true,
        createdBy: true,
      },
      orderBy: {
        nome: 'asc',
      },
    });

    // Filtrado aqui porque `mode: 'insensitive'` só existe no PostgreSQL, não no SQLite local
    const search = String(req.query.nome ?? '').trim().toLowerCase();
    const found = search ? users.filter((user) => user.nome.toLowerCase().includes(search)) : users;

    // "protegido": quem está logado não pode alterar essa conta (contas originais na demonstração)
    return res.json(found.map(({ createdBy, ...user }) => ({ ...user, protegido: !canManageUser(req.user, { ...user, createdBy }) })));
  } catch (error) {
    logger.error({ err: error }, 'Erro ao listar usuários');
    return res.status(500).json({ error: 'Erro interno ao listar usuários' });
  }
};

/**
 * PUT /api/users/:id
 * Atualiza os dados de um usuário específico.
 */
export const updateUser = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { nome, email, departamento, cargo, setor, ativo, password } = req.body;

    // Verifica se o usuário existe
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    if (!canManageUser(req.user, existingUser)) {
      return res.status(403).json({ error: PROTECTED_ACCOUNT_MESSAGE });
    }

    // Prepara os dados para atualização
    const dataToUpdate: any = {
      nome,
      email,
      departamento,
      cargo,
      setor,
      ativo,
    };

    // Se uma nova senha foi enviada, hasheia e atualiza
    if (password && password.trim() !== '') {
      dataToUpdate.password = await bcrypt.hash(password, 10);
    }

    // Atualiza o usuário
    const updatedUser = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
      select: {
        id: true,
        username: true,
        nome: true,
        email: true,
        departamento: true,
        cargo: true,
        setor: true,
        ativo: true,
      },
    });

    return res.json(updatedUser);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao atualizar usuário');
    return res.status(500).json({ error: 'Erro interno ao atualizar usuário' });
  }
};

/**
 * DELETE /api/users/:id
 * Remove um usuário permanentemente.
 */
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    logger.info({ id }, 'Tentativa de deletar usuário');


    // Verifica se o usuário existe
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    if (!canManageUser(req.user, existingUser)) {
      return res.status(403).json({ error: PROTECTED_ACCOUNT_MESSAGE });
    }

    // Não permite deletar o próprio usuário Logado (opcional mas recomendado)
    if (req.user?.id === id) {
      return res.status(400).json({ error: 'Você não pode deletar sua própria conta.' });
    }

    await prisma.user.delete({
      where: { id },
    });

    return res.json({ message: 'Usuário removido com sucesso' });
  } catch (error) {
    logger.error({ err: error }, 'Erro ao deletar usuário');
    return res.status(500).json({ error: 'Erro interno ao deletar usuário' });
  }
};

