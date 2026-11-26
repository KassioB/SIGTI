import { z } from 'zod';

export const demoLoginSchema = z.object({
  setor: z.enum(['ADMIN', 'GESTAO']),
});
