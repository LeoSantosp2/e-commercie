// @vitest-environment node
import {
  getRedirectUrl,
  unstable_doesMiddlewareMatch,
} from 'next/experimental/testing/server';
import { NextRequest, type NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { config, proxy } from '@/proxy';
import { ApiError } from '@/services/api';
import { logout, refreshTokens } from '@/services/auth';
import { toSessionCookies } from '@/utils/session-cookies';
import { revokeSession } from '@/utils/session-renewal';

import {
  FAKE_PRODUCT_DESTINATIONS,
  PRODUCT_DESTINATION,
} from './helpers/destinations';
import { resetSessions } from './helpers/session';

vi.mock('@/services/auth');

const SITE = 'http://site.test';
const TOKENS = { accessToken: 'access-new', refreshToken: 'refresh-new' };
const VALID = 'access_token=access-old; refresh_token=refresh-old';
const EXPIRED = 'refresh_token=refresh-old';

function visit(path: string, cookie = '', method = 'GET') {
  return proxy(
    new NextRequest(`${SITE}${path}`, {
      method,
      headers: { cookie: `outro=1; ${cookie}`, 'x-origem': 'teste' },
    }),
  );
}

/** Se a requisição segue para a página pedida. */
function isPassedOn(response: NextResponse) {
  return (
    response.headers.get('x-middleware-next') === '1' &&
    getRedirectUrl(response) === null
  );
}

/** Cookies que a página vai ler, depois do que o proxy mudou na requisição. */
function getPageCookies(response: NextResponse) {
  const cookies = response.headers.get('x-middleware-request-cookie');

  return cookies?.split('; ').sort();
}

beforeEach(() => {
  resetSessions();
  vi.mocked(refreshTokens).mockResolvedValue(TOKENS);
  vi.mocked(logout).mockResolvedValue();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('visitor', () => {
  it.each(['/', '/login', '/cadastro'])('should open %s', async (path) => {
    const response = await visit(path);

    expect(isPassedOn(response)).toBe(true);
    expect(response.cookies.getAll()).toEqual([]);
    expect(refreshTokens).not.toHaveBeenCalled();
  });
});

describe('valid session', () => {
  it('should open the page without renewing', async () => {
    const response = await visit('/carrinho', VALID);

    expect(isPassedOn(response)).toBe(true);
    expect(response.cookies.getAll()).toEqual([]);
    expect(refreshTokens).not.toHaveBeenCalled();
  });

  it.each(['/login', '/cadastro', '/login?voltar=1'])(
    'should leave %s for the store',
    async (path) => {
      const response = await visit(path, VALID);

      expect(getRedirectUrl(response)).toBe(`${SITE}/`);
      expect(refreshTokens).not.toHaveBeenCalled();
    },
  );

  it.each(['/login', '/cadastro'])(
    'should let a form sent to %s reach the Server Action',
    async (path) => {
      expect(isPassedOn(await visit(path, VALID, 'POST'))).toBe(true);
    },
  );
});

describe('renewal', () => {
  it('should give the new pair to the page and to the browser', async () => {
    const response = await visit('/carrinho', EXPIRED);

    expect(refreshTokens).toHaveBeenCalledExactlyOnceWith('refresh-old');
    expect(isPassedOn(response)).toBe(true);
    expect(getPageCookies(response)).toEqual([
      'access_token=access-new',
      'outro=1',
      'refresh_token=refresh-new',
    ]);
    expect(response.cookies.getAll()).toMatchObject(toSessionCookies(TOKENS));
    // Os outros headers da requisição continuam
    expect(response.headers.get('x-middleware-request-x-origem')).toBe('teste');
  });

  it('should send the new pair along with the redirect', async () => {
    const response = await visit('/login', EXPIRED);

    expect(getRedirectUrl(response)).toBe(`${SITE}/`);
    expect(response.cookies.getAll()).toMatchObject(toSessionCookies(TOKENS));
  });

  it('should also renew before a Server Action', async () => {
    const response = await visit('/login', EXPIRED, 'POST');

    expect(isPassedOn(response)).toBe(true);
    expect(getPageCookies(response)).toContain('refresh_token=refresh-new');
    expect(response.cookies.getAll()).toMatchObject(toSessionCookies(TOKENS));
  });

  it('should make one request for pages opened at the same time', async () => {
    const responses = await Promise.all([
      visit('/', EXPIRED),
      visit('/carrinho', EXPIRED),
    ]);

    expect(refreshTokens).toHaveBeenCalledTimes(1);
    responses.forEach((response) =>
      expect(response.cookies.get('refresh_token')?.value).toBe('refresh-new'),
    );
  });
});

describe('login destination', () => {
  const DESTINATION = 'destino=/finalizar-compra';

  it.each([
    `/login?${DESTINATION}`,
    `/cadastro?${DESTINATION}`,
    '/login?destino=%2Ffinalizar-compra',
  ])('should open the checkout from %s with a valid session', async (path) => {
    const response = await visit(path, VALID);

    expect(getRedirectUrl(response)).toBe(`${SITE}/finalizar-compra`);
  });

  it.each(['/login', '/cadastro'])(
    'should go back to the product from %s with a valid session',
    async (path) => {
      const response = await visit(
        `${path}?destino=${PRODUCT_DESTINATION}`,
        VALID,
      );

      expect(getRedirectUrl(response)).toBe(`${SITE}${PRODUCT_DESTINATION}`);
    },
  );

  // Sem isto, o link "Entre na sua conta" só recarregaria o produto
  it('should open the login from the product when the API refused the session', async () => {
    const response = await visit(
      `/login?destino=${PRODUCT_DESTINATION}&sessao=recusada`,
      VALID,
    );

    expect(isPassedOn(response)).toBe(true);
  });

  it.each([
    'https://site-falso.test',
    '//site-falso.test',
    '/finalizar-compra/x',
    '',
    ...FAKE_PRODUCT_DESTINATIONS,
  ])('should open the store with the invalid value %j', async (value) => {
    const response = await visit(
      `/login?destino=${encodeURIComponent(value)}`,
      VALID,
    );

    expect(getRedirectUrl(response)).toBe(`${SITE}/`);
  });

  it('should only redirect from the access pages', async () => {
    expect(isPassedOn(await visit(`/carrinho?${DESTINATION}`, VALID))).toBe(
      true,
    );
  });

  it('should open the checkout with the new pair after a renewal', async () => {
    const response = await visit(`/login?${DESTINATION}`, EXPIRED);

    expect(getRedirectUrl(response)).toBe(`${SITE}/finalizar-compra`);
    expect(response.cookies.getAll()).toMatchObject(toSessionCookies(TOKENS));
  });

  it('should open the login, without cookies, when the renewal is rejected', async () => {
    vi.mocked(refreshTokens).mockRejectedValue(
      new ApiError(401, 'Refresh token expirado'),
    );

    const response = await visit(`/login?${DESTINATION}`, EXPIRED);

    expect(isPassedOn(response)).toBe(true);
    expect(getPageCookies(response)).toEqual(['outro=1']);
    expect(response.cookies.get('refresh_token')?.value).toBe('');
  });

  // Sem isto, o checkout e o login se redirecionariam sem fim
  it('should open the login when the API refused the session of the cookies', async () => {
    const response = await visit(
      `/login?${DESTINATION}&sessao=recusada`,
      VALID,
    );

    expect(isPassedOn(response)).toBe(true);
  });

  it('should ignore another value of `sessao`', async () => {
    const response = await visit(`/login?${DESTINATION}&sessao=outra`, VALID);

    expect(getRedirectUrl(response)).toBe(`${SITE}/finalizar-compra`);
  });
});

describe('browser that did not receive the new cookies', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('should get the current pair with only the remaining lifetime', async () => {
    await visit('/', EXPIRED);
    await vi.advanceTimersByTimeAsync(5 * 60_000);

    const response = await visit('/carrinho', EXPIRED);

    expect(isPassedOn(response)).toBe(true);
    expect(refreshTokens).toHaveBeenCalledTimes(1);
    expect(getPageCookies(response)).toContain('access_token=access-new');
    expect(response.cookies.getAll()).toMatchObject([
      { name: 'access_token', value: 'access-new', maxAge: 540 },
      { name: 'refresh_token', value: 'refresh-new', maxAge: 604500 },
    ]);
  });

  it('should stay logged in when the API took more than 5 seconds', async () => {
    vi.mocked(refreshTokens).mockImplementationOnce(async () => {
      await new Promise((resolve) => setTimeout(resolve, 6000));
      return TOKENS;
    });
    const slowPage = visit('/', EXPIRED);
    await vi.advanceTimersByTimeAsync(5000);
    expect((await slowPage).cookies.getAll()).toEqual([]);

    await vi.advanceTimersByTimeAsync(2 * 60_000);
    const nextPage = await visit('/carrinho', EXPIRED);

    expect(refreshTokens).toHaveBeenCalledExactlyOnceWith('refresh-old');
    expect(nextPage.cookies.get('refresh_token')?.value).toBe('refresh-new');
  });
});

describe('ended session', () => {
  function expectVisitor(response: NextResponse) {
    expect(isPassedOn(response)).toBe(true);
    // A página já se comporta como a de um visitante
    expect(getPageCookies(response)).toEqual(['outro=1']);
    expect(
      response.cookies
        .getAll()
        .map(({ name, value, expires }) => [
          name,
          value,
          Number(new Date(expires as Date)),
        ]),
    ).toEqual([
      ['access_token', '', 0],
      ['refresh_token', '', 0],
    ]);
  }

  it.each(['/', '/login', '/cadastro'])(
    'should delete the cookies and open %s when the API refuses',
    async (path) => {
      vi.mocked(refreshTokens).mockRejectedValue(
        new ApiError(401, 'Refresh token expirado'),
      );

      expectVisitor(await visit(path, EXPIRED));
    },
  );

  it('should not accept cookies that came back after the logout', async () => {
    await revokeSession('refresh-old');

    expectVisitor(await visit('/login', VALID));
    expect(refreshTokens).not.toHaveBeenCalled();
  });
});

describe('API down', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(refreshTokens).mockRejectedValue(new ApiError(503, 'Falha'));
  });

  it('should open the page and keep the session', async () => {
    const response = await visit('/', EXPIRED);

    expect(isPassedOn(response)).toBe(true);
    expect(response.cookies.getAll()).toEqual([]);
    expect(getPageCookies(response)).toEqual([
      'outro=1',
      'refresh_token=refresh-old',
    ]);
  });

  it('should still leave the login page, since the user is logged in', async () => {
    const response = await visit('/login', EXPIRED);

    expect(getRedirectUrl(response)).toBe(`${SITE}/`);
    expect(response.cookies.getAll()).toEqual([]);
  });

  it('should not hold the page for more than 5 seconds', async () => {
    vi.useFakeTimers();
    vi.mocked(refreshTokens).mockReturnValue(new Promise(() => {}));

    const response = visit('/', EXPIRED);
    await vi.advanceTimersByTimeAsync(5000);

    expect(isPassedOn(await response)).toBe(true);
  });
});

describe('config.matcher', () => {
  const matches = (path: string, headers = {}) =>
    unstable_doesMiddlewareMatch({ config, url: `${SITE}${path}`, headers });
  const PREFETCH = { 'next-router-prefetch': '1' };

  it.each([
    '/',
    '/carrinho',
    '/login',
    '/cadastro',
    '/categoria/9b2e7c41-5d3a-4f6b-8e1c-2a3b4c5d6e7f?q=azul',
    '/produto/9b2e7c41-5d3a-4f6b-8e1c-2a3b4c5d6e7f',
    '/pagina-que-nao-existe',
  ])('should run on the page %s', (path) => {
    expect(matches(path)).toBe(true);
  });

  it.each([
    '/logo.png',
    '/favicon.ico',
    '/garments/t-shirt.svg',
    '/uploads/0f8e7d6c.webp',
    '/uploads/sem-extensao',
    '/_next/static/chunks/main.js',
    '/_next/image?url=%2Flogo.png&w=64&q=75',
  ])('should not run on the file %s', (path) => {
    expect(matches(path)).toBe(false);
  });

  it('should ignore prefetches, except where there is a redirect', () => {
    expect(matches('/', PREFETCH)).toBe(false);
    expect(matches('/carrinho', PREFETCH)).toBe(false);
    expect(matches('/login', PREFETCH)).toBe(true);
    expect(matches('/cadastro', PREFETCH)).toBe(true);
  });
});
