import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import prisma from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

const SALT_ROUNDS = 10;

// Contas usadas pelos botões de demonstração da tela de login
const DEMO_ACCOUNTS = {
  ADMIN: { username: 'demo.admin', nome: 'Administrador (demo)' },
  GESTAO: { username: 'demo.usuario', nome: 'Usuário comum (demo)' },
} as const;

const isDemoEnabled = () => process.env.DEMO_LOGIN === 'true';

/**
 * Gera o JWT com o setor no payload, grava o cookie de sessão e responde com os dados do usuário.
 */
function startSession(res: Response, user: { id: string; username: string; nome: string; setor: string }) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ error: 'JWT_SECRET não configurado no servidor' });
  }

  const token = jwt.sign(
    {
      id: user.id,
      username: user.username,
      nome: user.nome,
      setor: user.setor,
    },
    secret,
    { expiresIn: '8h' }
  );

  // Envia o token em um cookie httpOnly
  res.cookie('token', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    maxAge: 8 * 60 * 60 * 1000, // 8 horas em milissegundos
  });

  return res.json({
    user: {
      id: user.id,
      username: user.username,
      nome: user.nome,
      setor: user.setor,
    },
  });
}

/**
 * POST /api/auth/login
 * Autentica o usuário com username + senha e retorna um JWT com o setor no payload.
 */
export const login = async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Usuário e senha são obrigatórios' });
    }

    // Busca o usuário pelo username
    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      return res.status(401).json({ error: 'Usuário ou senha inválidos' });
    }

    if (!user.ativo) {
      return res.status(403).json({ error: 'Usuário desativado. Contate o administrador.' });
    }

    // Compara a senha com o hash armazenado
    const senhaValida = await bcrypt.compare(password, user.password);

    if (!senhaValida) {
      return res.status(401).json({ error: 'Usuário ou senha inválidos' });
    }

    return startSession(res, user);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao fazer login');
    return res.status(500).json({ error: 'Erro interno ao fazer login' });
  }
};

/**
 * POST /api/auth/logout
 * Limpa o cookie de autenticação.
 */
export const logout = async (req: Request, res: Response) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
  });
  return res.json({ message: 'Logout realizado com sucesso' });
};

/**
 * GET /api/auth/demo
 * Informa se o acesso de demonstração está ligado, para a tela de login mostrar os botões.
 */
export const demoStatus = (_req: Request, res: Response) => {
  return res.json({ enabled: isDemoEnabled() });
};

/**
 * POST /api/auth/demo
 * Entra sem senha na conta de demonstração do setor pedido. Só funciona com DEMO_LOGIN=true.
 * A conta é recriada ou reativada a cada acesso, então o botão continua funcionando mesmo que
 * um visitante a desative, exclua ou mude de setor.
 */
export const demoLogin = async (req: Request, res: Response) => {
  if (!isDemoEnabled()) {
    return res.status(404).json({ error: 'Acesso de demonstração desativado' });
  }

  try {
    const setor = req.body.setor as keyof typeof DEMO_ACCOUNTS;
    const { username, nome } = DEMO_ACCOUNTS[setor];

    const user = await prisma.user.upsert({
      where: { username },
      update: { nome, setor, ativo: true },
      // Senha aleatória: a conta só é usada pelo botão de demonstração
      create: {
        username,
        nome,
        setor,
        password: await bcrypt.hash(randomBytes(32).toString('hex'), SALT_ROUNDS),
      },
    });

    return startSession(res, user);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao entrar na demonstração');
    return res.status(500).json({ error: 'Erro interno ao entrar na demonstração' });
  }
};

/**
 * POST /api/auth/register
 * Cria um novo usuário. Apenas usuários do setor ADMIN podem registrar novos usuários.
 */
export const register = async (req: Request, res: Response) => {
  try {
    const { username, password, nome, setor, email, departamento, cargo } = req.body;

    if (!username || !password || !nome || !setor) {
      return res.status(400).json({
        error: 'Todos os campos são obrigatórios: username, password, nome, setor',
      });
    }

    // Valida se o setor é válido
    const setoresValidos = ['ADMIN', 'GESTAO'];
    if (!setoresValidos.includes(setor)) {
      return res.status(400).json({
        error: `Setor inválido. Valores permitidos: ${setoresValidos.join(', ')}`,
      });
    }

    // Verifica se o username já existe
    const existente = await prisma.user.findUnique({
      where: { username },
    });

    if (existente) {
      return res.status(409).json({ error: 'Nome de usuário já está em uso' });
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
        nome,
        setor,
        email,
        departamento,
        cargo,
      },
    });

    return res.status(201).json({
      id: user.id,
      username: user.username,
      nome: user.nome,
      setor: user.setor,
      email: user.email,
      departamento: user.departamento,
      cargo: user.cargo,
    });

  } catch (error) {
    logger.error({ err: error }, 'Erro ao registrar usuário');
    return res.status(500).json({ error: 'Erro interno ao registrar usuário' });
  }
};
