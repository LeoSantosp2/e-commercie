import { EMAIL_FIELD, type FormField } from '@/utils/form-fields';

type RegisterFieldName = 'name' | 'email' | 'password' | 'confirmPassword';

/** Na ordem da tela. */
export const REGISTER_FIELDS: FormField<RegisterFieldName>[] = [
  {
    name: 'name',
    label: 'Nome',
    type: 'text',
    autoComplete: 'name',
    error: 'Digite seu nome.',
    isValid: ({ name }) => name.length > 1,
  },
  EMAIL_FIELD,
  {
    name: 'password',
    label: 'Senha',
    type: 'password',
    autoComplete: 'new-password',
    error: 'Use pelo menos 8 caracteres.',
    isValid: ({ password }) => password.length >= 8,
  },
  {
    name: 'confirmPassword',
    label: 'Confirmar senha',
    type: 'password',
    autoComplete: 'new-password',
    error: 'Digite a mesma senha nos dois campos.',
    isValid: ({ password, confirmPassword }) =>
      confirmPassword.length > 0 && confirmPassword === password,
  },
];
