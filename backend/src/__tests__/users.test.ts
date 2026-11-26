import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';

// Mock Prisma
const mockPrisma = {
  user: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
};

// Quem está logado em cada teste (o middleware de autenticação é simulado)
const OWNER = { id: 'admin-id', username: 'admin', nome: 'Admin User', setor: 'ADMIN', ativo: true, createdBy: null };
let mockActor: Record<string, unknown> = OWNER;

vi.mock('../lib/prisma.js', () => ({
  default: mockPrisma,
}));

// Mock bcrypt
vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('new_hashed_password_mock'),
    compare: vi.fn().mockResolvedValue(true),
  },
}));

// Mock authMiddleware to bypass security checks for testing userRoutes
vi.mock('../middlewares/authMiddleware.js', () => ({
  authMiddleware: (req: any, res: any, next: any) => {
    req.user = mockActor;
    next();
  },
  authorize: () => (req: any, res: any, next: any) => next(),
}));

let app: any;

beforeAll(async () => {
  vi.resetModules();
  const mod = await import('../app.js');
  app = mod.default;
});

beforeEach(() => {
  vi.clearAllMocks();
  mockActor = OWNER;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('User Management Endpoints', () => {
  describe('GET /api/users', () => {
    it('should return a list of users', async () => {
      const mockUsers = [
        { id: '1', username: 'user1', nome: 'User One', email: 'u1@ex.com', setor: 'GESTAO', ativo: true },
        { id: '2', username: 'user2', nome: 'User Two', email: 'u2@ex.com', setor: 'ADMIN', ativo: true },
      ];
      mockPrisma.user.findMany.mockResolvedValue(mockUsers);

      const res = await request(app).get('/api/users');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockUsers.map((user) => ({ ...user, protegido: false })));
      expect(mockPrisma.user.findMany).toHaveBeenCalled();
    });

    it('should filter by name ignoring case', async () => {
      mockPrisma.user.findMany.mockResolvedValue([
        { id: '1', nome: 'User One' },
        { id: '2', nome: 'Other' },
      ]);

      const res = await request(app).get('/api/users?nome=uSeR');

      expect(res.status).toBe(200);
      expect(res.body).toEqual([{ id: '1', nome: 'User One', protegido: false }]);
    });
  });

  describe('PUT /api/users/:id', () => {
    it('should return 404 if user to update is not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .put('/api/users/non-existent')
        .send({ nome: 'Non Existent' });

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Usuário não encontrado');
    });

    it('should update normal fields and preserve password when password is empty', async () => {
      const existingUser = {
        id: '1',
        username: 'kassio',
        nome: 'Kassio',
        email: 'kassio@sigti.com',
        departamento: 'TI',
        cargo: 'Developer',
        setor: 'GESTAO',
        ativo: true,
        password: 'current_hashed_password',
      };

      const updatedUser = {
        id: '1',
        username: 'kassio',
        nome: 'Kassio Novo',
        email: 'kassio.new@sigti.com',
        departamento: 'TI',
        cargo: 'Senior Developer',
        setor: 'GESTAO',
        ativo: true,
      };

      mockPrisma.user.findUnique.mockResolvedValue(existingUser);
      mockPrisma.user.update.mockResolvedValue(updatedUser);

      const res = await request(app)
        .put('/api/users/1')
        .send({
          nome: 'Kassio Novo',
          email: 'kassio.new@sigti.com',
          departamento: 'TI',
          cargo: 'Senior Developer',
          setor: 'GESTAO',
          ativo: true,
          password: '', // empty password
        });

      expect(res.status).toBe(200);
      expect(res.body).toEqual(updatedUser);

      // Verify that prisma.user.update was called without the password field
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: {
          nome: 'Kassio Novo',
          email: 'kassio.new@sigti.com',
          departamento: 'TI',
          cargo: 'Senior Developer',
          setor: 'GESTAO',
          ativo: true,
        },
        select: expect.any(Object),
      });

      // Verify that bcrypt.hash was not called
      expect(bcrypt.hash).not.toHaveBeenCalled();
    });

    it('should update and hash the password when a new password is provided', async () => {
      const existingUser = {
        id: '1',
        username: 'kassio',
        nome: 'Kassio',
        email: 'kassio@sigti.com',
        departamento: 'TI',
        cargo: 'Developer',
        setor: 'GESTAO',
        ativo: true,
        password: 'current_hashed_password',
      };

      const updatedUser = {
        id: '1',
        username: 'kassio',
        nome: 'Kassio',
        email: 'kassio@sigti.com',
        departamento: 'TI',
        cargo: 'Developer',
        setor: 'GESTAO',
        ativo: true,
      };

      mockPrisma.user.findUnique.mockResolvedValue(existingUser);
      mockPrisma.user.update.mockResolvedValue(updatedUser);

      const res = await request(app)
        .put('/api/users/1')
        .send({
          nome: 'Kassio',
          email: 'kassio@sigti.com',
          departamento: 'TI',
          cargo: 'Developer',
          setor: 'GESTAO',
          ativo: true,
          password: 'newPassword123', // new password provided
        });

      expect(res.status).toBe(200);
      expect(res.body).toEqual(updatedUser);

      // Verify that bcrypt.hash was called with the new password and salt rounds of 10
      expect(bcrypt.hash).toHaveBeenCalledWith('newPassword123', 10);

      // Verify that prisma.user.update was called with the new hashed password
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: {
          nome: 'Kassio',
          email: 'kassio@sigti.com',
          departamento: 'TI',
          cargo: 'Developer',
          setor: 'GESTAO',
          ativo: true,
          password: 'new_hashed_password_mock', // hashed password from mock
        },
        select: expect.any(Object),
      });
    });
  });

  describe('DELETE /api/users/:id', () => {
    it('should return 404 if user to delete is not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const res = await request(app).delete('/api/users/non-existent');

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Usuário não encontrado');
    });

    it('should return 400 when trying to delete self', async () => {
      const existingUser = { id: 'admin-id', username: 'admin', nome: 'Admin' };
      mockPrisma.user.findUnique.mockResolvedValue(existingUser);

      const res = await request(app).delete('/api/users/admin-id');

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Você não pode deletar sua própria conta.');
    });

    it('should delete user successfully if not self', async () => {
      const existingUser = { id: 'user-to-delete', username: 'testuser', nome: 'Test User' };
      mockPrisma.user.findUnique.mockResolvedValue(existingUser);
      mockPrisma.user.delete.mockResolvedValue(existingUser);

      const res = await request(app).delete('/api/users/user-to-delete');

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Usuário removido com sucesso');
      expect(mockPrisma.user.delete).toHaveBeenCalledWith({
        where: { id: 'user-to-delete' },
      });
    });
  });
});

describe('Contas protegidas na demonstração', () => {
  const DEMO_ADMIN = { id: 'demo-admin-id', username: 'demo.admin', setor: 'ADMIN', ativo: true, createdBy: null };
  const KASSIO = { id: 'kassio-id', username: 'kassio', nome: 'Kassio', setor: 'ADMIN', ativo: true, createdBy: null };
  const DEMO_USER = { id: 'demo-user-id', username: 'demo.usuario', nome: 'Usuário comum (demo)', setor: 'GESTAO', ativo: true, createdBy: null };
  const VISITOR_MADE = { id: 'visitor-id', username: 'visitante', nome: 'Visitante', setor: 'GESTAO', ativo: true, createdBy: 'demo.admin' };
  const OWNER_MADE = { id: 'colleague-id', username: 'colega', nome: 'Colega', setor: 'GESTAO', ativo: true, createdBy: 'kassio' };

  const deactivate = (target: object) => {
    mockPrisma.user.findUnique.mockResolvedValue(target);
    mockPrisma.user.update.mockResolvedValue({ ...target, ativo: false });
    return request(app).put(`/api/users/${(target as { id: string }).id}`).send({ ativo: false });
  };
  const remove = (target: object) => {
    mockPrisma.user.findUnique.mockResolvedValue(target);
    mockPrisma.user.delete.mockResolvedValue(target);
    return request(app).delete(`/api/users/${(target as { id: string }).id}`);
  };

  beforeEach(() => {
    vi.stubEnv('DEMO_LOGIN', 'true');
    mockActor = DEMO_ADMIN;
  });

  it('o admin demo não desativa a outra conta demo', async () => {
    const res = await deactivate(DEMO_USER);
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/protegida/);
    expect(mockPrisma.user.update).not.toHaveBeenCalled();
  });

  it('o admin demo não altera nem exclui a conta do dono', async () => {
    expect((await deactivate(KASSIO)).status).toBe(403);
    expect((await request(app).put('/api/users/kassio-id').send({ password: 'tomada' })).status).toBe(403);
    expect((await remove(KASSIO)).status).toBe(403);
    expect(mockPrisma.user.update).not.toHaveBeenCalled();
    expect(mockPrisma.user.delete).not.toHaveBeenCalled();
  });

  it('o admin demo altera e exclui contas criadas depois, por ele ou por outra pessoa', async () => {
    expect((await deactivate(VISITOR_MADE)).status).toBe(200);
    expect((await remove(OWNER_MADE)).status).toBe(200);
  });

  it('um admin criado por um visitante também não mexe nas contas protegidas', async () => {
    mockActor = { id: 'visitor-admin-id', username: 'hacker', setor: 'ADMIN', ativo: true, createdBy: 'demo.admin' };
    expect((await deactivate(KASSIO)).status).toBe(403);
    expect((await remove(DEMO_USER)).status).toBe(403);
    expect((await deactivate(VISITOR_MADE)).status).toBe(200);
  });

  it('o dono continua podendo alterar as contas de demonstração', async () => {
    mockActor = KASSIO;
    expect((await deactivate(DEMO_USER)).status).toBe(200);
  });

  it('sem a demonstração ligada, não há contas protegidas', async () => {
    vi.stubEnv('DEMO_LOGIN', 'false');
    expect((await deactivate(KASSIO)).status).toBe(200);
  });

  it('a listagem marca o que o admin demo não pode alterar', async () => {
    mockPrisma.user.findMany.mockResolvedValue([KASSIO, DEMO_USER, VISITOR_MADE, OWNER_MADE]);
    const res = await request(app).get('/api/users');

    expect(res.status).toBe(200);
    expect(res.body.map((u: { username: string; protegido: boolean }) => [u.username, u.protegido])).toEqual([
      ['kassio', true],
      ['demo.usuario', true],
      ['visitante', false],
      ['colega', false],
    ]);
    expect(res.body[0]).not.toHaveProperty('createdBy');
  });

  it('contas cadastradas pelo app guardam quem as criou', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue({ id: 'new-id', username: 'novo', nome: 'Novo', setor: 'GESTAO' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'novo', password: 'senha123', nome: 'Novo', setor: 'GESTAO' });

    expect(res.status).toBe(201);
    expect(mockPrisma.user.create).toHaveBeenCalledWith({ data: expect.objectContaining({ createdBy: 'demo.admin' }) });
  });
});
