import { z } from 'zod';

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato deve ser YYYY-MM-DD');

export const dashboardQuerySchema = z
  .object({
    startDate: dateString.optional(),
    endDate: dateString.optional(),
    // Date#getTimezoneOffset() do navegador, em minutos
    tz: z.coerce.number().int().min(-840).max(840).optional(),
  })
  .refine((q) => !q.startDate || !q.endDate || q.startDate <= q.endDate, {
    message: 'startDate deve ser anterior ou igual a endDate',
    path: ['startDate'],
  });
