// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadUser, requireUser } from '@/utils/user-access';

import { buildAccessToken } from '../helpers/access-token';
import { uuid } from '../helpers/factories';
import { catchRedirect } from '../helpers/redirect';
import { cookieStore, openSession, resetSessions } from '../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});

const TOKEN = buildAccessToken({ sub: uuid(200), id: uuid(201) });
const USER = { id: uuid(200), accessToken: TOKEN };

const openWith = (accessToken: string) => () =>
  openSession('refresh-1', accessToken);

/** Situações em que não há um usuário. */
const VISITORS: [string, () => void][] = [
  ['there are no cookies', () => {}],
  [
    'only the access token is left',
    () => cookieStore.set({ name: 'access_token', value: TOKEN }),
  ],
  ['the token is not a JWT', openWith('token')],
  [
    'the payload is not JSON',
    openWith(`a.${Buffer.from('{sub').toString('base64url')}.c`),
  ],
  ['the payload is null', openWith(buildAccessToken(null))],
  ['the `sub` is missing', openWith(buildAccessToken({ id: uuid(200) }))],
  [
    'the `sub` is not only a UUID',
    openWith(buildAccessToken({ sub: `${uuid(200)}/x` })),
  ],
];

beforeEach(() => {
  resetSessions();
});

describe('loadUser', () => {
  it('should return the `sub` of the token, and the token', async () => {
    openSession('refresh-1', TOKEN);

    await expect(loadUser()).resolves.toEqual(USER);
  });

  it.each(VISITORS)('should be null when %s', async (_, prepare) => {
    prepare();

    await expect(loadUser()).resolves.toBeNull();
  });

  // A sessão ainda pode ser válida: não é o mesmo que um visitante
  it('should reject when the session could not be renewed', async () => {
    cookieStore.set({ name: 'refresh_token', value: 'refresh-1' });

    await expect(loadUser()).rejects.toMatchObject({
      name: 'ApiError',
      status: 503,
      message:
        'Não foi possível confirmar sua sessão. Tente novamente mais tarde.',
    });
  });
});

describe('requireUser', () => {
  it('should return the user', async () => {
    openSession('refresh-1', TOKEN);

    await expect(requireUser()).resolves.toEqual(USER);
  });

  it.each(VISITORS)('should go to the login when %s', async (_, prepare) => {
    prepare();

    await expect(catchRedirect(requireUser())).resolves.toMatchObject({
      url: '/login',
    });
  });

  it('should tell the login which page to open afterwards', async () => {
    await expect(
      catchRedirect(requireUser('/finalizar-compra')),
    ).resolves.toMatchObject({ url: '/login?destino=/finalizar-compra' });
  });

  it('should not go to the login when the session could not be renewed', async () => {
    cookieStore.set({ name: 'refresh_token', value: 'refresh-1' });

    await expect(requireUser()).rejects.toMatchObject({ status: 503 });
  });
});
