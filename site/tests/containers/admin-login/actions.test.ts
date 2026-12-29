// @vitest-environment node
import { inspect } from 'node:util';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loginEmployee } from '@/containers/admin-login/actions';
import { ApiError } from '@/services/api';
import { login, logout } from '@/services/auth';
import { findEmployee } from '@/services/employees';
import { toSessionCookies } from '@/utils/session-cookies';
import { isSessionEnded } from '@/utils/session-renewal';

import { buildEmployee, uuid } from '../../helpers/factories';
import { buildFormData } from '../../helpers/form-data';
import { getCookies, openSession, resetSessions } from '../../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('@/services/auth');
vi.mock('@/services/employees');

const PASSWORD = ' senha 123 ';
const LOGIN_RESPONSE = {
  id: uuid(500),
  accessToken: 'access-123',
  refreshToken: 'refresh-456',
};
const NOT_EMPLOYEE = {
  status: 'failed',
  message: 'Esta conta não é de funcionário.',
};

const METHODS = ['log', 'info', 'warn', 'error', 'debug'] as const;

const submit = (changes: Record<string, string> = {}) =>
  loginEmployee(
    buildFormData({
      email: ' joao@empresa.com ',
      password: PASSWORD,
      ...changes,
    }),
  );

function expectNoSecretsInLogs() {
  const logs = METHODS.flatMap(
    (method) => vi.mocked(console[method]).mock.calls,
  )
    .map((args) => inspect(args, { depth: null }))
    .join('\n');

  [PASSWORD, 'access-123', 'refresh-456'].forEach((secret) =>
    expect(logs).not.toContain(secret),
  );
}

beforeEach(() => {
  resetSessions();
  vi.mocked(login).mockResolvedValue(LOGIN_RESPONSE);
  vi.mocked(logout).mockResolvedValue();
  vi.mocked(findEmployee).mockResolvedValue(buildEmployee());
  METHODS.forEach((method) =>
    vi.spyOn(console, method).mockImplementation(() => {}),
  );
});

describe('employee', () => {
  it('should save the session without returning the tokens', async () => {
    // toStrictEqual: nenhum campo a mais pode ir para o navegador
    await expect(submit()).resolves.toStrictEqual({ status: 'success' });

    expect(login).toHaveBeenCalledExactlyOnceWith({
      email: 'joao@empresa.com',
      password: PASSWORD,
    });
    expect(findEmployee).toHaveBeenCalledExactlyOnceWith(
      uuid(500),
      'access-123',
    );
    expect(getCookies()).toEqual(toSessionCookies(LOGIN_RESPONSE));
    expect(logout).not.toHaveBeenCalled();
    expectNoSecretsInLogs();
  });

  it('should end the session that was open and keep the new one', async () => {
    openSession('refresh-before');

    await submit();

    expect(logout).toHaveBeenCalledExactlyOnceWith('refresh-before');
    expect(getCookies()).toEqual(toSessionCookies(LOGIN_RESPONSE));
    expect(isSessionEnded('refresh-456')).toBe(false);
  });

  it('should change nothing before the role is confirmed', async () => {
    openSession('refresh-before');
    const before = getCookies();
    vi.mocked(findEmployee).mockImplementation(async () => {
      expect(getCookies()).toEqual(before);
      expect(logout).not.toHaveBeenCalled();
      return buildEmployee();
    });

    await expect(submit()).resolves.toEqual({ status: 'success' });
    expect(findEmployee).toHaveBeenCalledTimes(1);
  });
});

describe.each([
  { visitor: 'a visitor', session: undefined },
  { visitor: 'a logged-in user', session: 'refresh-before' },
])('refused login of $visitor', ({ session }) => {
  let before: ReturnType<typeof getCookies>;

  beforeEach(() => {
    if (session) openSession(session);
    before = getCookies();
  });

  /** Os tokens novos deixam de valer, e nada muda para o navegador. */
  function expectOnlyNewTokensRevoked() {
    expect(logout).toHaveBeenCalledExactlyOnceWith('refresh-456');
    expect(isSessionEnded('refresh-456')).toBe(true);
    expect(isSessionEnded('refresh-before')).toBe(false);
    expect(getCookies()).toEqual(before);
    expectNoSecretsInLogs();
  }

  it('should refuse an account that is not an employee', async () => {
    vi.mocked(findEmployee).mockResolvedValue(null);

    await expect(submit()).resolves.toStrictEqual(NOT_EMPLOYEE);
    expectOnlyNewTokensRevoked();
  });

  it('should refuse it even if the API does not revoke the tokens', async () => {
    vi.mocked(findEmployee).mockResolvedValue(null);
    vi.mocked(logout).mockRejectedValue(new ApiError(503, 'Fora do ar'));

    await expect(submit()).resolves.toStrictEqual(NOT_EMPLOYEE);
    expectOnlyNewTokensRevoked();
  });

  it.each([401, 403, 429, 500, 503])(
    'should report the failure %i of the role check',
    async (status) => {
      vi.mocked(findEmployee).mockRejectedValue(
        new ApiError(status, 'Tente de novo', {
          cause: new Error('access-123 refresh-456'),
        }),
      );

      // Não dá para dizer que a conta não é de funcionário
      await expect(submit()).resolves.toStrictEqual({
        status: 'failed',
        message: 'Tente de novo',
      });
      expectOnlyNewTokensRevoked();
    },
  );

  it('should revoke the tokens before rethrowing an unexpected error', async () => {
    vi.mocked(findEmployee).mockRejectedValue(new Error('bug'));

    await expect(submit()).rejects.toThrow('bug');
    expectOnlyNewTokensRevoked();
  });

  it.each([
    [401, 'E-mail ou senha inválidos'],
    [429, 'Muitas tentativas. Tente novamente em 20 minutos'],
    [503, 'Não foi possível conectar ao servidor.'],
  ])(
    'should only report the status %i of the login',
    async (status, message) => {
      vi.mocked(login).mockRejectedValue(new ApiError(status, message));

      await expect(submit()).resolves.toStrictEqual({
        status: 'failed',
        message,
      });
      expect(findEmployee).not.toHaveBeenCalled();
      expect(logout).not.toHaveBeenCalled();
      expect(getCookies()).toEqual(before);
      expectNoSecretsInLogs();
    },
  );

  it.each([
    [
      { email: 'joao' },
      { email: 'Digite um email completo, como nome@exemplo.com.' },
    ],
    [{ password: '' }, { password: 'Digite sua senha.' }],
  ])('should not call the API with %j', async (changes, errors) => {
    await expect(submit(changes)).resolves.toEqual({
      status: 'invalid',
      errors,
    });
    expect(login).not.toHaveBeenCalled();
    expect(getCookies()).toEqual(before);
  });
});

it.each([
  { input: undefined },
  { input: { email: 'joao@empresa.com', password: 'senha1234' } },
])('should not call the API when it receives $input', async ({ input }) => {
  await expect(loginEmployee(input)).resolves.toMatchObject({
    status: 'invalid',
  });
  expect(login).not.toHaveBeenCalled();
});
