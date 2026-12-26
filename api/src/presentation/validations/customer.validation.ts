import { z } from 'zod';

import { onlyDigits } from '@/presentation/validations/helpers';

export const customerSchema = z.object({
  name: z
    .string('O nome é obrigatório')
    .trim()
    .min(1, 'O nome não pode estar vazio'),
  email: z.string().trim().toLowerCase().pipe(z.email('E-mail inválido')),
  password: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres'),
  cpf: z
    .string()
    .transform(onlyDigits)
    .pipe(z.string().length(11, 'O CPF deve ter 11 dígitos'))
    .optional(),
  phoneNumber: z
    .string()
    .transform(onlyDigits)
    .pipe(z.string().min(10, 'Telefone inválido').max(11, 'Telefone inválido'))
    .optional(),
  dateOfBirth: z.iso
    .date('Data de nascimento inválida (use AAAA-MM-DD)')
    .transform((value) => new Date(value))
    .optional(),
});

export const updateCustomerSchema = customerSchema.pick({
  name: true,
  cpf: true,
  phoneNumber: true,
  dateOfBirth: true,
});
