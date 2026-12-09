import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';

const delegate = () => ({
  findMany: vi.fn(),
  findUnique: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
});

const mockPrisma = {
  category: delegate(),
  equipment: delegate(),
  requester: delegate(),
};

const ADMIN = { id: 'admin-id', username: 'admin', setor: 'ADMIN', createdBy: null };
const GESTAO = { id: 'user-id', username: 'gestao', setor: 'GESTAO', createdBy: null };
let mockActor: Record<string, unknown> = ADMIN;

vi.mock('../lib/prisma.js', () => ({ default: mockPrisma }));

// Autenticação simulada; o authorize respeita o setor de quem está logado
vi.mock('../middlewares/authMiddleware.js', () => ({
  authMiddleware: (req: any, _res: any, next: any) => {
    req.user = mockActor;
    next();
  },
  authorize:
    (...setores: string[]) =>
    (req: any, res: any, next: any) =>
      setores.includes(req.user.setor) ? next() : res.status(403).json({ error: 'Acesso negado' }),
}));

let app: any;

beforeAll(async () => {
  vi.resetModules();
  app = (await import('../app.js')).default;
});

beforeEach(() => {
  vi.clearAllMocks();
  mockActor = ADMIN;
});

describe('Cadastros (categorias, equipamentos, solicitantes)', () => {
  it('lista só os ativos por padrão, com a contagem de chamados', async () => {
    mockPrisma.requester.findMany.mockResolvedValue([]);

    const res = await request(app).get('/api/requesters');

    expect(res.status).toBe(200);
    expect(mockPrisma.requester.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { ativo: true },
        include: { _count: { select: { tickets: true } } },
      }),
    );
  });

  it('lista todos com ?todos=true', async () => {
    mockPrisma.equipment.findMany.mockResolvedValue([]);

    await request(app).get('/api/equipments?todos=true');

    expect(mockPrisma.equipment.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
  });

  it('recusa um cadastro com campo vazio', async () => {
    const res = await request(app).post('/api/requesters').send({ nome: 'Rita Gomes', cargo: '', unidade: 'Centro', setor: 'Coleta' });

    expect(res.status).toBe(422);
    expect(mockPrisma.requester.create).not.toHaveBeenCalled();
  });

  it('qualquer usuário cadastra pelo formulário de chamado', async () => {
    mockActor = GESTAO;
    mockPrisma.category.create.mockResolvedValue({ id: 'c1', descricao: 'Rede', ativo: true });

    const res = await request(app).post('/api/categories').send({ descricao: '  Rede ' });

    expect(res.status).toBe(201);
    expect(mockPrisma.category.create).toHaveBeenCalledWith({ data: { descricao: 'Rede' } });
  });

  it('administrador edita e inativa', async () => {
    mockPrisma.category.findUnique.mockResolvedValue({ id: 'c1', descricao: 'Rede', ativo: true });
    mockPrisma.category.update.mockResolvedValue({ id: 'c1', descricao: 'Redes', ativo: false });

    const res = await request(app).put('/api/categories/c1').send({ descricao: 'Redes', ativo: false });

    expect(res.status).toBe(200);
    expect(mockPrisma.category.update).toHaveBeenCalledWith({ where: { id: 'c1' }, data: { descricao: 'Redes', ativo: false } });
  });

  it('usuário comum não edita cadastros', async () => {
    mockActor = GESTAO;

    const res = await request(app).put('/api/requesters/r1').send({ ativo: false });

    expect(res.status).toBe(403);
    expect(mockPrisma.requester.update).not.toHaveBeenCalled();
  });

  it('responde 404 ao editar um cadastro que não existe', async () => {
    mockPrisma.equipment.findUnique.mockResolvedValue(null);

    const res = await request(app).put('/api/equipments/nao-existe').send({ nome: 'PC Triagem 01' });

    expect(res.status).toBe(404);
    expect(mockPrisma.equipment.update).not.toHaveBeenCalled();
  });
});
