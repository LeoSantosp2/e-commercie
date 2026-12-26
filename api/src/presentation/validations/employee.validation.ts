import { z } from 'zod';

export const employeeSchema = z.object({
  name: z
    .string('O nome é obrigatório')
    .trim()
    .min(1, 'O nome não pode estar vazio'),
  email: z.string().trim().toLowerCase().pipe(z.email('E-mail inválido')),
  password: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres'),
});

export const updateEmployeeSchema = employeeSchema.pick({
  name: true,
});
