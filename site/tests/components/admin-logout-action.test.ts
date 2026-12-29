// @vitest-environment node
// Prepara o Node como o servidor do Next.js: o contexto das actions depende disto
import 'next/dist/server/node-environment-baseline';

import { actionAsyncStorage } from 'next/dist/server/app-render/action-async-storage.external';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { logoutEmployee } from '@/components/admin-header/actions';
import { ApiError } from '@/services/api';
import { logout } from '@/services/auth';

import { catchRedirect } from '../helpers/redirect';
import { getCookies, openSession, resetSessions } from '../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('@/services/auth');

// `replace`: o botão voltar do navegador não retorna à administração
const LOGIN = { type: 'replace', url: '/admin/login' };

/** Como uma Server Action, em que o `redirect` usa `push` por padrão. */
const runLogout = () =>
  catchRedirect(actionAsyncStorage.run({ isAction: true }, logoutEmployee));

describe('logoutEmployee', () => {
  beforeEach(() => {
    resetSessions();
    vi.mocked(logout).mockResolvedValue();
  });

  it('should end the session and go to the employee login', async () => {
    openSession('refresh-1');

    await expect(runLogout()).resolves.toEqual(LOGIN);

    expect(getCookies()).toEqual([]);
    expect(logout).toHaveBeenCalledExactlyOnceWith('refresh-1');
  });

  it('should log out even if the API is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(logout).mockRejectedValue(new ApiError(503, 'Fora do ar'));
    openSession('refresh-1');

    await expect(runLogout()).resolves.toEqual(LOGIN);

    expect(getCookies()).toEqual([]);
  });

  it('should go to the login when the session is already over', async () => {
    await expect(runLogout()).resolves.toEqual(LOGIN);

    expect(logout).not.toHaveBeenCalled();
  });
});
