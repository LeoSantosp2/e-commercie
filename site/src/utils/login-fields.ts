import { EMAIL_FIELD, type FormField } from './form-fields';

/** Login de clientes e de funcionários, na ordem da tela. */
export const LOGIN_FIELDS: FormField<'email' | 'password'>[] = [
  EMAIL_FIELD,
  {
    name: 'password',
    label: 'Senha',
    type: 'password',
    autoComplete: 'current-password',
    error: 'Digite sua senha.',
    isValid: ({ password }) => password.length > 0,
  },
];
