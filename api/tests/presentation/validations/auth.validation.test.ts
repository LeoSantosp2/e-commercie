import {
  loginSchema,
  logoutSchema,
  refreshSchema,
} from '@/presentation/validations/auth.validation';

import { issuesOf } from '../../helpers/zod';

describe('loginSchema', () => {
  it('should normalize the e-mail', () => {
    expect(
      loginSchema.parse({ email: '  Maria@Email.COM ', password: 'x' }),
    ).toEqual({ email: 'maria@email.com', password: 'x' });
  });

  it('should reject an invalid e-mail and a missing password', () => {
    expect(issuesOf(loginSchema, { email: 'maria' })).toEqual({
      email: 'E-mail inválido',
      password: 'A senha é obrigatória',
    });
  });

  it('should reject an empty password', () => {
    expect(
      issuesOf(loginSchema, { email: 'maria@email.com', password: '' }),
    ).toEqual({ password: 'A senha não pode estar vazia' });
  });
});

describe('refreshSchema', () => {
  it('should trim the refresh token', () => {
    expect(refreshSchema.parse({ refreshToken: ' token ' })).toEqual({
      refreshToken: 'token',
    });
  });

  it.each([
    [{}, 'O refresh token é obrigatório'],
    [{ refreshToken: '  ' }, 'O refresh token não pode estar vazio'],
  ])('should reject %p', (input, message) => {
    expect(issuesOf(refreshSchema, input)).toEqual({ refreshToken: message });
  });
});

describe('logoutSchema', () => {
  it('should be the same schema as refresh', () => {
    expect(logoutSchema).toBe(refreshSchema);
  });
});
