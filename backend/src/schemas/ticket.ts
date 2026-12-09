import { z } from 'zod';

export const createTicketSchema = z.object({
  protocolo: z.string().min(1, 'Protocolo é obrigatório'),
  solicitante: z.string().min(1, 'Solicitante é obrigatório'),
  requesterId: z.string().optional(),
  departamento: z.string().min(1, 'Departamento é obrigatório'),
  categoryId: z.string().optional(),
  equipmentId: z.string().optional(),
  titulo: z.string().min(1, 'Título é obrigatório'),
  descricao: z.string().min(1, 'Descrição é obrigatória'),
  classificacao: z.string().optional(),
  prioridade: z.string().optional(),
});

export const PRIORITIES = ['Crítica', 'Alta', 'Média', 'Baixa'] as const;

/** Edição dos dados do chamado; status, arquivamento e comentários têm rotas próprias. */
export const editTicketSchema = z
  .object({
    titulo: z.string().trim().min(1, 'Título é obrigatório').optional(),
    descricao: z.string().trim().min(1, 'Descrição é obrigatória').optional(),
    classificacao: z.string().trim().min(1).optional(),
    prioridade: z.enum(PRIORITIES, { message: 'Prioridade inválida' }).optional(),
    requesterId: z.string().min(1).optional(),
    categoryId: z.string().min(1).nullable().optional(),
    equipmentId: z.string().min(1).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nada para alterar' });

export const updateTicketSchema = z.object({
  status: z.string().min(1, 'Status é obrigatório'),
  history: z.object({
    from: z.string(),
    to: z.string(),
    user: z.string(),
    date: z.iso.datetime(),
  }).optional(),
});
