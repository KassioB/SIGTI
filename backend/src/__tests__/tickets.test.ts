import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';

const mockPrisma = {
  ticket: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  requester: {
    findUnique: vi.fn(),
  },
};

vi.mock('../lib/prisma.js', () => ({ default: mockPrisma }));

vi.mock('../middlewares/authMiddleware.js', () => ({
  authMiddleware: (req: any, _res: any, next: any) => {
    req.user = { id: 'admin-id', username: 'admin', setor: 'ADMIN', createdBy: null };
    next();
  },
  authorize: () => (_req: any, _res: any, next: any) => next(),
}));

let app: any;

beforeAll(async () => {
  vi.resetModules();
  app = (await import('../app.js')).default;
});

beforeEach(() => {
  vi.clearAllMocks();
});

const HOUR = 60 * 60 * 1000;

const ticket = (overrides: Record<string, unknown> = {}) => ({
  id: 't1',
  protocolo: '20261205093000123',
  titulo: 'Sistema LIS fora do ar',
  descricao: 'Não abre na coleta',
  solicitante: 'Ana Ribeiro',
  departamento: 'Atendimento',
  prioridade: 'Crítica',
  status: 'backlog',
  isArchived: false,
  createdAt: new Date(Date.now() - HOUR),
  updatedAt: new Date(Date.now() - HOUR),
  history: [],
  comments: [],
  category: null,
  equipment: null,
  requester: null,
  ...overrides,
});

describe('Chamados', () => {
  it('lista com o prazo calculado como no painel', async () => {
    mockPrisma.ticket.findMany.mockResolvedValue([ticket()]);

    const res = await request(app).get('/api/tickets');

    expect(res.status).toBe(200);
    // Crítica tem 4 h; aberto há 1 h, restam cerca de 3 h
    expect(res.body[0].sla).toMatchObject({ state: 'on_track', targetHours: 4 });
    expect(res.body[0].sla.remainingHours).toBeCloseTo(3, 0);
  });

  it('chamado arquivado não tem prazo', async () => {
    mockPrisma.ticket.findMany.mockResolvedValue([ticket({ isArchived: true, status: 'finalizado' })]);

    const res = await request(app).get('/api/tickets?archived=true');

    expect(res.body[0].sla).toBeNull();
    expect(mockPrisma.ticket.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { isArchived: true } }));
  });

  it('busca um chamado pelo id', async () => {
    mockPrisma.ticket.findUnique.mockResolvedValue(ticket());

    const res = await request(app).get('/api/tickets/t1');

    expect(res.status).toBe(200);
    expect(res.body.id).toBe('t1');
  });

  it('responde 404 para chamado inexistente', async () => {
    mockPrisma.ticket.findUnique.mockResolvedValue(null);

    const res = await request(app).get('/api/tickets/nao-existe');

    expect(res.status).toBe(404);
  });

  it('edita título e prioridade', async () => {
    mockPrisma.ticket.findUnique.mockResolvedValue({ isArchived: false });
    mockPrisma.ticket.update.mockResolvedValue(ticket({ titulo: 'LIS fora do ar', prioridade: 'Alta' }));

    const res = await request(app).patch('/api/tickets/t1').send({ titulo: 'LIS fora do ar', prioridade: 'Alta' });

    expect(res.status).toBe(200);
    expect(mockPrisma.ticket.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 't1' }, data: { titulo: 'LIS fora do ar', prioridade: 'Alta' } }),
    );
  });

  it('ao trocar o solicitante, copia nome e setor dele', async () => {
    mockPrisma.ticket.findUnique.mockResolvedValue({ isArchived: false });
    mockPrisma.requester.findUnique.mockResolvedValue({ id: 'r2', nome: 'Rita Gomes', setor: 'Coleta' });
    mockPrisma.ticket.update.mockResolvedValue(ticket());

    await request(app).patch('/api/tickets/t1').send({ requesterId: 'r2' });

    expect(mockPrisma.ticket.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { requesterId: 'r2', solicitante: 'Rita Gomes', departamento: 'Coleta' } }),
    );
  });

  it('recusa prioridade inválida', async () => {
    const res = await request(app).patch('/api/tickets/t1').send({ prioridade: 'Urgentíssima' });

    expect(res.status).toBe(422);
    expect(mockPrisma.ticket.update).not.toHaveBeenCalled();
  });

  it('recusa edição vazia', async () => {
    const res = await request(app).patch('/api/tickets/t1').send({});

    expect(res.status).toBe(422);
  });

  it('não edita chamado arquivado', async () => {
    mockPrisma.ticket.findUnique.mockResolvedValue({ isArchived: true });

    const res = await request(app).patch('/api/tickets/t1').send({ titulo: 'Novo título' });

    expect(res.status).toBe(400);
    expect(mockPrisma.ticket.update).not.toHaveBeenCalled();
  });
});
