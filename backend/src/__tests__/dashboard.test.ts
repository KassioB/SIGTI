import { describe, it, expect, vi, beforeAll } from 'vitest';
import request from 'supertest';

const mockPrisma: any = {
  ticket: {
    findMany: vi.fn().mockResolvedValue([]),
    update: vi.fn().mockResolvedValue({ id: '1' }),
  },
  history: {
    create: vi.fn().mockResolvedValue({}),
  },
  user: {
    findMany: vi.fn().mockResolvedValue([]),
  },
  $transaction: (run: (tx: unknown) => unknown) => run(mockPrisma),
};

vi.mock('../lib/prisma.js', () => ({
  default: mockPrisma,
}));

vi.mock('../middlewares/authMiddleware.js', () => ({
  authMiddleware: (req: any, res: any, next: any) => {
    req.user = { id: 'admin-id', username: 'admin', nome: 'Admin', setor: 'ADMIN', ativo: true };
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

describe('GET /api/health', () => {
  it('should return ok status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body).toHaveProperty('timestamp');
  });
});

describe('Dashboard routes — validation', () => {
  it('should reject invalid date format on /summary', async () => {
    const res = await request(app).get('/api/dashboard/summary?startDate=01-01-2024');
    expect(res.status).toBe(422);
    expect(res.body.error).toBe('Dados inválidos');
    expect(res.body.details).toBeDefined();
  });

  it('should reject startDate after endDate on /summary', async () => {
    const res = await request(app).get('/api/dashboard/summary?startDate=2024-02-01&endDate=2024-01-01');
    expect(res.status).toBe(422);
  });

  it('should reject out-of-range timezone offset on /summary', async () => {
    const res = await request(app).get('/api/dashboard/summary?tz=9999');
    expect(res.status).toBe(422);
  });

  it('should return snapshot and period on /summary', async () => {
    const res = await request(app).get('/api/dashboard/summary?startDate=2024-01-01&endDate=2024-01-31&tz=180');
    expect(res.status).toBe(200);
    expect(res.body.snapshot.open).toBe(0);
    expect(res.body.period.start).toBe('2024-01-01');
    expect(res.body.period.end).toBe('2024-01-31');
    expect(res.body.period.series).toHaveLength(31);
    expect(res.body.snapshot.queue).toEqual([]);
    expect(res.body.team).toEqual([]);
  });
});

describe('Ticket routes — validation', () => {
  it('should reject empty body on POST /api/tickets', async () => {
    const res = await request(app).post('/api/tickets').send({});
    expect(res.status).toBe(422);
    expect(res.body.error).toBe('Dados inválidos');
  });

  it('should reject missing status on PATCH /api/tickets/1/status', async () => {
    const res = await request(app).patch('/api/tickets/1/status').send({});
    expect(res.status).toBe(422);
  });

  it('should keep the history entry on PATCH /api/tickets/1/status', async () => {
    const history = { from: 'Para Fazer', to: 'Em Andamento', user: 'admin', date: '2024-01-01T12:00:00.000Z' };
    const res = await request(app).patch('/api/tickets/1/status').send({ status: 'pending', history });
    expect(res.status).toBe(200);
    expect(mockPrisma.history.create).toHaveBeenCalledWith({ data: { ...history, ticketId: '1' } });
  });
});
