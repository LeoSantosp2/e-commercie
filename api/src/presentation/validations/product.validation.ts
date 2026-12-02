import { z } from 'zod';

export const productSchema = z.object({
  name: z.string().trim().min(1, 'O nome não pode estar vazio'),
  description: z.string().trim().min(1, 'A descrição não pode estar vazia'),
  price: z.number().int().min(1, 'O preço não pode estar vazio'),
  categoryId: z.string().trim().min(1, 'A categoria não pode estar vazio'),
});
