import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('E-mail inválido')),
  password: z
    .string('A senha é obrigatória')
    .min(1, 'A senha não pode estar vazia'),
});

export const refreshSchema = z.object({
  refreshToken: z
    .string('O refresh token é obrigatório')
    .trim()
    .min(1, 'O refresh token não pode estar vazio'),
});

export const logoutSchema = refreshSchema;
