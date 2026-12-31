import {
  EMAIL_FIELD,
  NEW_PASSWORD_FIELDS,
  type FormField,
} from '@/utils/form-fields';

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
  ...NEW_PASSWORD_FIELDS,
];
