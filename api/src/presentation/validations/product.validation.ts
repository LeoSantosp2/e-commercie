import { z } from 'zod';

import { SIZES } from '@/domain/entities/product.entity';

// Maior valor aceito por uma coluna INTEGER do PostgreSQL
const MAX_INTEGER = 2147483647;

const stockSchema = z.object({
  size: z.enum(SIZES, 'O tamanho deve ser P, M, G ou GG'),
  quantity: z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? 'A quantidade é obrigatória'
          : 'A quantidade deve ser um número',
    })
    .int('A quantidade deve ser um número inteiro')
    .min(0, 'A quantidade não pode ser negativa')
    .max(MAX_INTEGER, `A quantidade não pode ser maior que ${MAX_INTEGER}`),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, 'O nome não pode estar vazio'),
  description: z.string().trim().min(1, 'A descrição não pode estar vazia'),
  price: z
    .number()
    .int()
    .min(1, 'O preço não pode estar vazio')
    .max(MAX_INTEGER, `O preço não pode ser maior que ${MAX_INTEGER}`),
  categoryId: z.string().trim().min(1, 'A categoria não pode estar vazio'),
  stocks: z
    .array(stockSchema, 'O estoque é obrigatório')
    .refine(
      (stocks) =>
        new Set(stocks.map((stock) => stock.size)).size === stocks.length,
      'O estoque não pode ter tamanhos repetidos',
    ),
});
