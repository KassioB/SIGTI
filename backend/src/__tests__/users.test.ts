import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';

// Mock Prisma
const mockPrisma = {
  user: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
};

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
    req.user = { id: 'admin-id', username: 'admin', nome: 'Admin User', setor: 'ADMIN', ativo: true };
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
      expect(res.body).toEqual(mockUsers);
      expect(mockPrisma.user.findMany).toHaveBeenCalled();
    });

    it('should filter by name ignoring case', async () => {
      mockPrisma.user.findMany.mockResolvedValue([
        { id: '1', nome: 'User One' },
        { id: '2', nome: 'Other' },
      ]);

      const res = await request(app).get('/api/users?nome=uSeR');

      expect(res.status).toBe(200);
      expect(res.body).toEqual([{ id: '1', nome: 'User One' }]);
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
