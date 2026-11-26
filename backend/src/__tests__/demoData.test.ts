import { describe, it, expect, vi, beforeEach } from 'vitest';

const HOUR = 60 * 60 * 1000;
const NOW = new Date('2026-11-26T15:00:00-03:00');

const created: any[] = [];
const mockPrisma: any = {
  ticket: {
    aggregate: vi.fn(),
    findMany: vi.fn().mockResolvedValue([]),
    deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
    create: vi.fn(async ({ data }: any) => created.push(data)),
    update: vi.fn(),
  },
  category: { findMany: vi.fn().mockResolvedValue([{ id: 'c1', descricao: 'Impressora não funciona' }]) },
  equipment: { findMany: vi.fn().mockResolvedValue([]) },
  requester: { findMany: vi.fn().mockResolvedValue([{ id: 'r1', nome: 'Maria', setor: 'Recepção', unidade: 'Centro' }]) },
  user: { upsert: vi.fn().mockResolvedValue({}) },
  $transaction: (run: (tx: unknown) => unknown) => run(mockPrisma),
};

vi.mock('../lib/prisma.js', () => ({ default: mockPrisma }));

const { refreshDemoDataIfStale, generateDemoData } = await import('../services/demoData.js');

const generatedAt = (date: Date | null) => mockPrisma.ticket.aggregate.mockResolvedValue({ _min: { updatedAt: date } });

beforeEach(() => {
  created.length = 0;
  vi.clearAllMocks();
});

describe('refreshDemoDataIfStale', () => {
  it('leaves data generated less than 6 hours ago alone', async () => {
    generatedAt(new Date(NOW.getTime() - 5 * HOUR));
    expect(await refreshDemoDataIfStale(NOW)).toBeNull();
    expect(mockPrisma.ticket.deleteMany).not.toHaveBeenCalled();
  });

  it('regenerates data older than 6 hours, ending at "now"', async () => {
    generatedAt(new Date(NOW.getTime() - 7 * HOUR));
    const result = await refreshDemoDataIfStale(NOW);

    expect(result).toMatchObject({ created: 200 });
    expect(mockPrisma.ticket.deleteMany).toHaveBeenCalledWith({ where: { protocolo: { startsWith: 'DEMO-' } } });
    expect(created).toHaveLength(200);
    const latest = Math.max(...created.map((t) => t.createdAt.getTime()));
    expect(latest).toBeLessThanOrEqual(NOW.getTime());
    expect(NOW.getTime() - latest).toBeLessThan(4 * 24 * HOUR);
  });

  it('generates data when there is none yet', async () => {
    generatedAt(null);
    expect(await refreshDemoDataIfStale(NOW)).toMatchObject({ created: 200 });
  });
});

describe('generateDemoData', () => {
  it('attributes the work to the fictional technicians', async () => {
    await generateDemoData({ count: 30, now: NOW });

    const upserted = mockPrisma.user.upsert.mock.calls.map(([args]: any) => args.where.username);
    expect(upserted).toEqual(['ana.souza', 'bruno.lima', 'carla.mendes']);
    const actors = new Set(created.flatMap((t) => t.history.create.map((h: any) => h.user)));
    expect([...actors].every((user) => upserted.includes(user))).toBe(true);
  });

  it('refuses to run without the base seed', async () => {
    mockPrisma.category.findMany.mockResolvedValueOnce([]);
    await expect(generateDemoData({ now: NOW })).rejects.toThrow(/seed base/);
    expect(mockPrisma.ticket.deleteMany).not.toHaveBeenCalled();
  });
});
