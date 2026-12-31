import {
  EMAIL_FIELD,
  NEW_PASSWORD_FIELDS,
  type FormField,
} from '@/utils/form-fields';

type EmployeeFieldName = 'name' | 'email' | 'password' | 'confirmPassword';

/**
 * Na ordem da tela. Sem preenchimento automático: os dados são de outra pessoa,
 * não de quem está cadastrando.
 */
export const EMPLOYEE_FIELDS: FormField<EmployeeFieldName>[] = [
  {
    name: 'name',
    label: 'Nome',
    type: 'text',
    autoComplete: 'off',
    error: 'Digite o nome do funcionário.',
    isValid: ({ name }) => name.length > 1,
  },
  { ...EMAIL_FIELD, autoComplete: 'off' },
  ...NEW_PASSWORD_FIELDS,
];
