import { z } from 'zod';

const text = (label: string) => z.string().trim().min(1, `${label} é obrigatório`);

// Cadastros usados nas listas de escolha do chamado. Na edição, todos os campos são opcionais.

export const createCategorySchema = z.object({
  descricao: text('Descrição'),
});

export const updateCategorySchema = createCategorySchema.partial().extend({
  ativo: z.boolean().optional(),
});

export const createRequesterSchema = z.object({
  nome: text('Nome'),
  cargo: text('Cargo'),
  unidade: text('Unidade'),
  setor: text('Setor'),
});

export const updateRequesterSchema = createRequesterSchema.partial().extend({
  ativo: z.boolean().optional(),
});

export const createEquipmentSchema = z.object({
  nome: text('Nome'),
  marcaModelo: text('Marca e modelo'),
  unidade: text('Unidade'),
  setor: text('Setor'),
});

export const updateEquipmentSchema = createEquipmentSchema.partial().extend({
  ativo: z.boolean().optional(),
});
