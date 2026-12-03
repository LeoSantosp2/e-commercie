import { z } from 'zod';

export const imageSchema = z.object({
  position: z.number().int().min(0, 'A posição não pode ser negativa'),
  isPrimary: z.boolean(),
});
