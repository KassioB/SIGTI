import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';

const mockPrisma = {
  user: {
    upsert: vi.fn(),
  },
};

vi.mock('../lib/prisma.js', () => ({
  default: mockPrisma,
}));

let app: any;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret';
  vi.resetModules();
  const mod = await import('../app.js');
  app = mod.default;
});

beforeEach(() => {
  vi.clearAllMocks();
  process.env.DEMO_LOGIN = 'true';
});

afterEach(() => {
  delete process.env.DEMO_LOGIN;
});

describe('Demo access', () => {
  it('should report whether demo access is enabled', async () => {
    expect((await request(app).get('/api/auth/demo')).body).toEqual({ enabled: true });

    delete process.env.DEMO_LOGIN;
    expect((await request(app).get('/api/auth/demo')).body).toEqual({ enabled: false });
  });

  it('should return 404 and touch nothing when demo access is disabled', async () => {
    delete process.env.DEMO_LOGIN;

    const res = await request(app).post('/api/auth/demo').send({ setor: 'ADMIN' });

    expect(res.status).toBe(404);
    expect(mockPrisma.user.upsert).not.toHaveBeenCalled();
  });

  it('should reject an unknown sector', async () => {
    const res = await request(app).post('/api/auth/demo').send({ setor: 'ROOT' });

    expect(res.status).toBe(422);
    expect(mockPrisma.user.upsert).not.toHaveBeenCalled();
  });

  it('should sign in to the demo account, recreating or reactivating it', async () => {
    const demoUser = { id: 'd1', username: 'demo.usuario', nome: 'Usuário comum (demo)', setor: 'GESTAO' };
    mockPrisma.user.upsert.mockResolvedValue({ ...demoUser, password: 'hash', ativo: true });

    const res = await request(app).post('/api/auth/demo').send({ setor: 'GESTAO' });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual(demoUser);
    expect(res.headers['set-cookie']?.[0]).toMatch(/^token=/);

    const args = mockPrisma.user.upsert.mock.calls[0]![0];
    expect(args.where).toEqual({ username: 'demo.usuario' });
    expect(args.update).toEqual({ nome: 'Usuário comum (demo)', setor: 'GESTAO', ativo: true });
    expect(args.create.password).not.toBe('');
  });
});
