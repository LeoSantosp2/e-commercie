import { z } from 'zod';

import { onlyDigits } from '@/presentation/validations/helpers';

export const addressSchema = z.object({
  address: z
    .string('O endereço é obrigatório')
    .trim()
    .min(1, 'O endereço não pode estar vazio'),
  number: z
    .number('O número é obrigatório')
    .int('O número deve ser inteiro')
    .positive('O número deve ser maior que zero'),
  complement: z
    .string()
    .trim()
    .min(1, 'O complemento não pode estar vazio')
    .optional(),
  neighborhood: z
    .string('O bairro é obrigatório')
    .trim()
    .min(1, 'O bairro não pode estar vazio'),
  zipCode: z
    .string('O CEP é obrigatório')
    .transform(onlyDigits)
    .pipe(z.string().length(8, 'O CEP deve ter 8 dígitos')),
  city: z
    .string('A cidade é obrigatória')
    .trim()
    .min(1, 'A cidade não pode estar vazia'),
  state: z
    .string('O estado é obrigatório')
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, 'O estado deve ser a sigla com 2 letras (ex: SP)'),
});
