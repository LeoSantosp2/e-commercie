import { describe, expect, it } from 'vitest';

import {
  EMAIL_FIELD,
  getFormErrors,
  hasErrors,
  readFormValues,
  type FormField,
} from '@/utils/form-fields';

const PASSWORD_FIELD: FormField<'password'> = {
  name: 'password',
  label: 'Senha',
  type: 'password',
  autoComplete: 'current-password',
  error: 'Digite sua senha.',
  isValid: ({ password }) => password.length > 0,
};
const FIELDS: FormField<'email' | 'password'>[] = [EMAIL_FIELD, PASSWORD_FIELD];

describe('readFormValues', () => {
  it('should read only the given fields, trimming all but the password', () => {
    const data = new FormData();
    data.set('email', '  maria@email.com ');
    data.set('password', ' senha 123 ');
    data.set('role', 'admin');

    expect(readFormValues(FIELDS, data)).toEqual({
      email: 'maria@email.com',
      password: ' senha 123 ',
    });
  });

  it.each([
    { data: new FormData() },
    { data: undefined },
    { data: null },
    { data: 'email=maria@email.com' },
    { data: { email: 'maria@email.com', password: 'senha1234' } },
  ])('should read $data as empty values', ({ data }) => {
    expect(readFormValues(FIELDS, data)).toEqual({ email: '', password: '' });
  });
});

describe('getFormErrors', () => {
  it('should return the message of each invalid field', () => {
    const errors = getFormErrors(FIELDS, { email: 'maria', password: '' });

    expect(errors).toEqual({
      email: 'Digite um email completo, como nome@exemplo.com.',
      password: 'Digite sua senha.',
    });
    expect(hasErrors(errors)).toBe(true);
  });

  it('should be empty when every field is valid', () => {
    const errors = getFormErrors(FIELDS, {
      email: 'maria@email.com',
      password: 'x',
    });

    expect(errors).toEqual({});
    expect(hasErrors(errors)).toBe(false);
  });
});

describe('EMAIL_FIELD', () => {
  it.each(['maria@email.com', 'maria.silva+loja@sub.email.com.br'])(
    'should accept %s',
    (email) => {
      expect(EMAIL_FIELD.isValid({ email })).toBe(true);
    },
  );

  it.each([
    '',
    'maria',
    'maria@',
    '@email.com',
    'maria@email',
    'maria@email.',
    'maria@@email.com',
    'maria silva@email.com',
  ])('should reject "%s"', (email) => {
    expect(EMAIL_FIELD.isValid({ email })).toBe(false);
  });
});
