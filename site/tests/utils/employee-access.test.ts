// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { findEmployee } from '@/services/employees';
import { loadEmployee, requireEmployee } from '@/utils/employee-access';

import { buildAccessToken } from '../helpers/access-token';
import { buildEmployee, uuid } from '../helpers/factories';
import { catchRedirect } from '../helpers/redirect';
import { cookieStore, openSession, resetSessions } from '../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('@/services/employees');

const EMPLOYEE = buildEmployee();
const TOKEN = buildAccessToken({ sub: EMPLOYEE.id });

const FAILURES = [
  new ApiError(429, 'Muitas tentativas'),
  new ApiError(500, 'Erro interno do servidor'),
  new ApiError(502, 'Resposta inválida'),
  new ApiError(503, 'Sem conexão'),
  new Error('bug'),
];

beforeEach(() => {
  resetSessions();
  // Quem não deveria chegar à API ganharia acesso, e o teste falharia
  vi.mocked(findEmployee).mockResolvedValue(EMPLOYEE);
});

describe('loadEmployee', () => {
  it('should return the employee confirmed by the API', async () => {
    openSession('refresh-1', TOKEN);

    await expect(loadEmployee()).resolves.toEqual(EMPLOYEE);
    expect(findEmployee).toHaveBeenCalledExactlyOnceWith(EMPLOYEE.id, TOKEN);
  });

  it('should use only the `sub` of the token as the id', async () => {
    const token = buildAccessToken({
      sub: uuid(501),
      id: uuid(502),
      userId: uuid(503),
    });
    openSession('refresh-1', token);

    await loadEmployee();

    expect(findEmployee).toHaveBeenCalledExactlyOnceWith(uuid(501), token);
  });

  it('should be null for a visitor, without calling the API', async () => {
    await expect(loadEmployee()).resolves.toBeNull();
    expect(findEmployee).not.toHaveBeenCalled();
  });

  it('should be null when only the access token is left', async () => {
    cookieStore.set({ name: 'access_token', value: TOKEN });

    await expect(loadEmployee()).resolves.toBeNull();
    expect(findEmployee).not.toHaveBeenCalled();
  });

  it('should be null for a customer', async () => {
    openSession('refresh-1', TOKEN);
    vi.mocked(findEmployee).mockResolvedValue(null);

    await expect(loadEmployee()).resolves.toBeNull();
  });

  it.each([401, 403])(
    'should be null when the API refuses the token with %i',
    async (status) => {
      openSession('refresh-1', TOKEN);
      vi.mocked(findEmployee).mockRejectedValue(
        new ApiError(status, 'Acesso negado'),
      );

      await expect(loadEmployee()).resolves.toBeNull();
    },
  );

  it.each(FAILURES)(
    'should reject when the API cannot confirm: %s',
    async (error) => {
      openSession('refresh-1', TOKEN);
      vi.mocked(findEmployee).mockRejectedValue(error);

      await expect(loadEmployee()).rejects.toBe(error);
    },
  );

  it('should reject when the session could not be renewed', async () => {
    cookieStore.set({ name: 'refresh_token', value: 'refresh-1' });

    await expect(loadEmployee()).rejects.toMatchObject({ status: 503 });
    expect(findEmployee).not.toHaveBeenCalled();
  });

  it.each([
    ['has a single part', 'token'],
    ['has no payload', 'a..c'],
    ['has invalid JSON', `a.${Buffer.from('{sub').toString('base64url')}.c`],
    ['has a null payload', buildAccessToken(null)],
    ['has a text payload', buildAccessToken(EMPLOYEE.id)],
    ['has no `sub`', buildAccessToken({ id: EMPLOYEE.id })],
    ['has a numeric `sub`', buildAccessToken({ sub: 1 })],
    ['has a list as the `sub`', buildAccessToken({ sub: [EMPLOYEE.id] })],
    ['has a `sub` with a path', buildAccessToken({ sub: `${EMPLOYEE.id}/x` })],
    ['has an empty `sub`', buildAccessToken({ sub: '' })],
  ])(
    'should be null, without calling the API, when the token %s',
    async (_, token) => {
      openSession('refresh-1', token);

      await expect(loadEmployee()).resolves.toBeNull();
      expect(findEmployee).not.toHaveBeenCalled();
    },
  );
});

describe('requireEmployee', () => {
  it('should return the employee', async () => {
    openSession('refresh-1', TOKEN);

    await expect(requireEmployee()).resolves.toEqual(EMPLOYEE);
  });

  it('should send a visitor to the employee login', async () => {
    await expect(catchRedirect(requireEmployee())).resolves.toMatchObject({
      url: '/admin/login',
    });
  });

  it('should send a customer to the employee login', async () => {
    openSession('refresh-1', TOKEN);
    vi.mocked(findEmployee).mockResolvedValue(null);

    await expect(catchRedirect(requireEmployee())).resolves.toMatchObject({
      url: '/admin/login',
    });
  });

  // Nem acesso, nem login: a página de erro permite tentar de novo
  it.each(FAILURES)('should not hide a failure: %s', async (error) => {
    openSession('refresh-1', TOKEN);
    vi.mocked(findEmployee).mockRejectedValue(error);

    await expect(requireEmployee()).rejects.toBe(error);
  });
});
