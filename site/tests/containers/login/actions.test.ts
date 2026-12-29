// @vitest-environment node
import { inspect } from 'node:util';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loginCustomer } from '@/containers/login/actions';
import { ApiError } from '@/services/api';
import { login, logout } from '@/services/auth';
import { toSessionCookies } from '@/utils/session-cookies';

import { buildFormData } from '../../helpers/form-data';
import { getCookies, openSession, resetSessions } from '../../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('@/services/auth');

const PASSWORD = ' senha 123 ';
// A resposta da API também traz os dados do usuário
const LOGIN_RESPONSE = {
  accessToken: 'access-123',
  refreshToken: 'refresh-456',
  id: '9b2e7c41-5d3a-4f6b-8e1c-2a3b4c5d6e7f',
  name: 'Maria Silva',
  email: 'maria@email.com',
};

const buildData = (changes: Record<string, string> = {}) =>
  buildFormData({ email: ' maria@email.com ', password: PASSWORD, ...changes });

/** Tudo o que foi escrito no console, para procurar dados sigilosos. */
function getLogs() {
  return (['log', 'info', 'warn', 'error', 'debug'] as const)
    .flatMap((method) => vi.mocked(console[method]).mock.calls)
    .map((args) => inspect(args, { depth: null }))
    .join('\n');
}

beforeEach(() => {
  resetSessions();
  vi.mocked(logout).mockResolvedValue();
  (['log', 'info', 'warn', 'error', 'debug'] as const).forEach((method) =>
    vi.spyOn(console, method).mockImplementation(() => {}),
  );
});

describe('loginCustomer', () => {
  it('should save the session without returning the tokens', async () => {
    vi.mocked(login).mockResolvedValue(LOGIN_RESPONSE);

    // toStrictEqual: nenhum campo a mais pode ir para o navegador
    await expect(loginCustomer(buildData())).resolves.toStrictEqual({
      status: 'success',
    });

    expect(login).toHaveBeenCalledExactlyOnceWith({
      email: 'maria@email.com',
      password: PASSWORD,
    });
    expect(getCookies()).toEqual(toSessionCookies(LOGIN_RESPONSE));
    expect(getLogs()).toBe('');
  });

  it.each([
    [
      { email: 'maria' },
      { email: 'Digite um email completo, como nome@exemplo.com.' },
    ],
    [{ password: '' }, { password: 'Digite sua senha.' }],
  ])('should not call the API with %j', async (changes, errors) => {
    await expect(loginCustomer(buildData(changes))).resolves.toEqual({
      status: 'invalid',
      errors,
    });
    expect(login).not.toHaveBeenCalled();
    expect(getCookies()).toEqual([]);
  });

  it.each([
    { input: undefined },
    { input: { email: 'maria@email.com', password: 'senha1234' } },
  ])('should not call the API when it receives $input', async ({ input }) => {
    await expect(loginCustomer(input)).resolves.toMatchObject({
      status: 'invalid',
    });
    expect(login).not.toHaveBeenCalled();
  });

  it('should not say which credential is wrong', async () => {
    vi.mocked(login).mockRejectedValue(
      new ApiError(401, 'E-mail ou senha inválidos'),
    );

    await expect(loginCustomer(buildData())).resolves.toEqual({
      status: 'failed',
      message: 'E-mail ou senha inválidos',
    });
    expect(getCookies()).toEqual([]);
  });

  it('should mark the field that the API rejected', async () => {
    const details = [
      { code: 'invalid_format', path: ['email'], message: 'Email inválido' },
    ];
    vi.mocked(login).mockRejectedValue(
      new ApiError(400, 'Erro de validação', { details }),
    );

    await expect(loginCustomer(buildData())).resolves.toEqual({
      status: 'invalid',
      errors: { email: 'Digite um email completo, como nome@exemplo.com.' },
    });
    expect(getCookies()).toEqual([]);
  });

  it.each([429, 500, 503])(
    'should report the status %i without a session or secrets in the log',
    async (status) => {
      vi.mocked(login).mockRejectedValue(new ApiError(status, 'Mensagem'));

      await expect(loginCustomer(buildData())).resolves.toEqual({
        status: 'failed',
        message: 'Mensagem',
      });
      expect(getCookies()).toEqual([]);
      expect(getLogs()).not.toContain(PASSWORD);
    },
  );

  it('should rethrow errors that did not come from the API', async () => {
    vi.mocked(login).mockRejectedValue(new Error('bug'));

    await expect(loginCustomer(buildData())).rejects.toThrow('bug');
    expect(getCookies()).toEqual([]);
  });
});

describe('loginCustomer with a session already open', () => {
  beforeEach(() => {
    openSession('refresh-before');
  });

  it('should end the previous session and save the new one', async () => {
    vi.mocked(login).mockResolvedValue(LOGIN_RESPONSE);

    await loginCustomer(buildData());

    expect(logout).toHaveBeenCalledExactlyOnceWith('refresh-before');
    expect(getCookies()).toEqual(toSessionCookies(LOGIN_RESPONSE));
  });

  it('should save the new session even if the API fails to end the other', async () => {
    vi.mocked(login).mockResolvedValue(LOGIN_RESPONSE);
    vi.mocked(logout).mockRejectedValue(new ApiError(503, 'Fora do ar'));

    await expect(loginCustomer(buildData())).resolves.toEqual({
      status: 'success',
    });
    expect(getCookies()).toEqual(toSessionCookies(LOGIN_RESPONSE));
  });

  it.each([401, 429, 503])(
    'should keep the open session when the login fails with %i',
    async (status) => {
      vi.mocked(login).mockRejectedValue(new ApiError(status, 'Mensagem'));

      await loginCustomer(buildData());

      expect(logout).not.toHaveBeenCalled();
      expect(getCookies()).toMatchObject([
        { name: 'access_token' },
        { name: 'refresh_token', value: 'refresh-before' },
      ]);
    },
  );
});
