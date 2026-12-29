// @vitest-environment node
import { inspect } from 'node:util';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import type { AuthTokens } from '@/types/auth';
import {
  isSessionEnded,
  renewSession,
  revokeSession,
} from '@/utils/session-renewal';

import { createDeferred } from '../helpers/deferred';
import { getSessionStore, resetSessions } from '../helpers/session';

const { refreshTokens, logout } = vi.hoisted(() => ({
  refreshTokens: vi.fn<(refreshToken: string) => Promise<AuthTokens>>(),
  logout: vi.fn<(refreshToken: string) => Promise<void>>(),
}));

// As mesmas funções valem para as duas cópias do módulo, no teste do estado
vi.mock('@/services/auth', () => ({ refreshTokens, logout }));

const OLD = 'refresh-old';
const NEW = 'refresh-new';
const TOKENS: AuthTokens = { accessToken: 'access-new', refreshToken: NEW };
const RENEWED = {
  status: 'renewed',
  tokens: TOKENS,
  issuedAt: expect.any(Number),
};
const REJECTED = { status: 'rejected' };
const UNAVAILABLE = { status: 'unavailable' };

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;

/** Se a promise já terminou, sem esperar por ela. */
async function isSettled(promise: Promise<unknown>) {
  let settled = false;
  void promise.then(() => (settled = true));
  await vi.advanceTimersByTimeAsync(0);
  return settled;
}

/**
 * Imita a API: cada refresh token vale uma vez, e reutilizar um deles encerra
 * tudo. Os tokens novos são `token-1`, `token-2` e assim por diante.
 */
function mockStrictApi() {
  const used = new Set<string>();
  const reused: string[] = [];

  refreshTokens.mockImplementation(async (token) => {
    if (used.has(token)) reused.push(token);
    if (reused.length > 0) throw new ApiError(401, 'Refresh token inválido');
    used.add(token);

    return {
      accessToken: `access-${used.size}`,
      refreshToken: `token-${used.size}`,
    };
  });

  return { reused };
}

const getSentTokens = () => refreshTokens.mock.calls.map(([token]) => token);

async function getTokens(refreshToken: string) {
  const result = await renewSession(refreshToken);

  if (result.status !== 'renewed') {
    throw new Error(`Expected a renewed session, but it was ${result.status}`);
  }

  return result.tokens;
}

const getLogs = () =>
  vi
    .mocked(console.error)
    .mock.calls.map((args) => inspect(args, { depth: null }))
    .join('\n');

beforeEach(() => {
  vi.useFakeTimers();
  resetSessions();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  logout.mockResolvedValue();
});

afterEach(() => {
  vi.useRealTimers();
});

// Enviar o mesmo refresh token duas vezes encerra todas as sessões do usuário
describe('sending each refresh token only once', () => {
  it('should share one request between concurrent calls', async () => {
    const { promise, resolve } = createDeferred<AuthTokens>();
    refreshTokens.mockReturnValue(promise);

    const calls = [renewSession(OLD), renewSession(OLD), renewSession(OLD)];
    resolve(TOKENS);

    await expect(Promise.all(calls)).resolves.toEqual([
      RENEWED,
      RENEWED,
      RENEWED,
    ]);
    expect(refreshTokens).toHaveBeenCalledExactlyOnceWith(OLD);
  });

  it('should reuse the pair for 14 minutes and then send only the new token', async () => {
    const { reused } = mockStrictApi();
    await renewSession(OLD);

    await vi.advanceTimersByTimeAsync(14 * MINUTE - 1);
    await expect(getTokens(OLD)).resolves.toMatchObject({
      refreshToken: 'token-1',
    });
    expect(getSentTokens()).toEqual([OLD]);

    await vi.advanceTimersByTimeAsync(1);
    await expect(getTokens(OLD)).resolves.toMatchObject({
      refreshToken: 'token-2',
    });
    expect(getSentTokens()).toEqual([OLD, 'token-1']);
    expect(reused).toEqual([]);
  });

  it('should give the current pair to a browser that is days behind', async () => {
    const { reused } = mockStrictApi();
    let current = OLD;
    for (let day = 0; day < 4; day++) {
      ({ refreshToken: current } = await getTokens(current));
      await vi.advanceTimersByTimeAsync(DAY);
    }
    await renewSession(current);
    expect(refreshTokens).toHaveBeenCalledTimes(5);

    // Todos os tokens já trocados levam ao par atual, sem consultar a API
    for (const stale of [OLD, 'token-1', 'token-2', 'token-3', 'token-4']) {
      await expect(getTokens(stale)).resolves.toEqual({
        accessToken: 'access-5',
        refreshToken: 'token-5',
      });
    }
    expect(refreshTokens).toHaveBeenCalledTimes(5);
    expect(reused).toEqual([]);
  });

  it('should make one request for different tokens of the same session', async () => {
    const { reused } = mockStrictApi();
    await renewSession(OLD);
    await vi.advanceTimersByTimeAsync(14 * MINUTE);
    await renewSession('token-1');
    await vi.advanceTimersByTimeAsync(14 * MINUTE);

    const results = await Promise.all(
      [OLD, 'token-1', 'token-2'].map(getTokens),
    );

    expect(getSentTokens()).toEqual([OLD, 'token-1', 'token-2']);
    expect(results.map(({ refreshToken }) => refreshToken)).toEqual([
      'token-3',
      'token-3',
      'token-3',
    ]);
    expect(reused).toEqual([]);
  });

  it('should never reuse a token in a long sequence of renewals', async () => {
    const { reused } = mockStrictApi();

    // Um navegador preso ao primeiro token e outro que acompanha as trocas
    let current = OLD;
    for (let round = 0; round < 50; round++) {
      const [{ refreshToken }] = await Promise.all(
        [current, OLD].map(getTokens),
      );
      current = refreshToken;
      await vi.advanceTimersByTimeAsync(14 * MINUTE);
    }

    expect(refreshTokens).toHaveBeenCalledTimes(50);
    expect(new Set(getSentTokens()).size).toBe(50);
    expect(reused).toEqual([]);
  });

  it('should tell when the renewal was requested', async () => {
    const start = Date.now();
    const { promise, resolve } = createDeferred<AuthTokens>();
    refreshTokens.mockReturnValue(promise);
    const renewal = renewSession(OLD);
    await vi.advanceTimersByTimeAsync(3 * SECOND);
    resolve(TOKENS);

    // A demora da API também conta no prazo dos tokens
    await expect(renewal).resolves.toEqual({ ...RENEWED, issuedAt: start });
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    await expect(renewSession(OLD)).resolves.toEqual({
      ...RENEWED,
      issuedAt: start,
    });
  });

  it('should not mix the sessions of different users', async () => {
    refreshTokens.mockImplementation(async (token) => ({
      accessToken: `access-for-${token}`,
      refreshToken: `next-of-${token}`,
    }));

    const [first, second] = await Promise.all(['a', 'b'].map(getTokens));
    expect(first.refreshToken).toBe('next-of-a');
    expect(second.refreshToken).toBe('next-of-b');

    await revokeSession('a');
    expect(isSessionEnded('next-of-a')).toBe(true);
    expect(isSessionEnded('next-of-b')).toBe(false);
  });

  it('should share the state with the other bundle of the server', async () => {
    refreshTokens.mockResolvedValue(TOKENS);
    await renewSession(OLD);

    // O proxy e as Server Actions têm cópias separadas do módulo
    vi.resetModules();
    const otherBundle = await import('@/utils/session-renewal');

    expect(otherBundle.renewSession).not.toBe(renewSession);
    await expect(otherBundle.renewSession(OLD)).resolves.toEqual(RENEWED);
    expect(refreshTokens).toHaveBeenCalledTimes(1);

    await otherBundle.revokeSession(OLD);
    expect(isSessionEnded(OLD)).toBe(true);
  });
});

describe('API failures', () => {
  it.each([400, 401])(
    'should reject the session on the status %i, without insisting',
    async (status) => {
      refreshTokens.mockRejectedValue(new ApiError(status, 'Inválido'));

      await expect(renewSession(OLD)).resolves.toEqual(REJECTED);
      await expect(renewSession(OLD)).resolves.toEqual(REJECTED);
      expect(refreshTokens).toHaveBeenCalledTimes(1);
    },
  );

  it('should end every token of a session that the API rejects', async () => {
    refreshTokens.mockResolvedValueOnce(TOKENS);
    await renewSession(OLD);
    await vi.advanceTimersByTimeAsync(14 * MINUTE);
    refreshTokens.mockRejectedValue(new ApiError(401, 'Expirado'));

    await expect(renewSession(OLD)).resolves.toEqual(REJECTED);

    // A API já aceitou esta sessão: o prazo de 15 minutos não vale para ela
    await vi.advanceTimersByTimeAsync(DAY);
    await expect(renewSession(OLD)).resolves.toEqual(REJECTED);
    await expect(renewSession(NEW)).resolves.toEqual(REJECTED);
    expect(getSentTokens()).toEqual([OLD, NEW]);
  });

  it.each([
    ['429', new ApiError(429, 'Muitas tentativas')],
    ['500', new ApiError(500, 'Erro interno do servidor')],
    ['a network failure', new ApiError(503, 'Sem conexão')],
    ['an unexpected error', new Error('bug')],
  ])('should keep the session on %s and try again later', async (_, error) => {
    refreshTokens.mockRejectedValueOnce(error);
    refreshTokens.mockResolvedValueOnce(TOKENS);

    await expect(renewSession(OLD)).resolves.toEqual(UNAVAILABLE);
    await expect(renewSession(OLD)).resolves.toEqual(RENEWED);
    expect(refreshTokens).toHaveBeenCalledTimes(2);
  });
});

describe('slow API', () => {
  it('should stop waiting after 5 seconds', async () => {
    refreshTokens.mockReturnValue(new Promise(() => {}));
    const renewal = renewSession(OLD);

    await vi.advanceTimersByTimeAsync(5 * SECOND - 1);
    await expect(isSettled(renewal)).resolves.toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await expect(renewal).resolves.toEqual(UNAVAILABLE);
  });

  it('should wait for the request in progress instead of repeating it', async () => {
    const { promise, resolve } = createDeferred<AuthTokens>();
    refreshTokens.mockReturnValue(promise);
    const first = renewSession(OLD);
    await vi.advanceTimersByTimeAsync(5 * SECOND);
    await expect(first).resolves.toEqual(UNAVAILABLE);

    const second = renewSession(OLD);
    await vi.advanceTimersByTimeAsync(3 * SECOND);
    resolve(TOKENS);

    await expect(second).resolves.toEqual(RENEWED);
    expect(refreshTokens).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['2 minutes', 2 * MINUTE, [OLD]],
    ['2 days', 2 * DAY, [OLD, 'token-1']],
  ])(
    'should keep the user logged in when the answer was late and the next page opens %s later',
    async (_, delay, sent) => {
      const { reused } = mockStrictApi();
      const answer = refreshTokens.getMockImplementation()!;
      refreshTokens.mockImplementationOnce(async (token) => {
        const tokens = await answer(token);
        await new Promise((resolve) => setTimeout(resolve, 6 * SECOND));
        return tokens;
      });
      const page = renewSession(OLD);
      await vi.advanceTimersByTimeAsync(5 * SECOND);
      await expect(page).resolves.toEqual(UNAVAILABLE);

      // O navegador ainda tem o token antigo, que a API já trocou
      await vi.advanceTimersByTimeAsync(delay);

      await expect(renewSession(OLD)).resolves.toMatchObject({
        status: 'renewed',
      });
      expect(getSentTokens()).toEqual(sent);
      expect(reused).toEqual([]);
    },
  );
});

describe('logout', () => {
  it('should revoke the token and refuse it without calling the API', async () => {
    await revokeSession(OLD);

    expect(logout).toHaveBeenCalledExactlyOnceWith(OLD);
    expect(isSessionEnded(OLD)).toBe(true);
    await expect(renewSession(OLD)).resolves.toEqual(REJECTED);
    expect(refreshTokens).not.toHaveBeenCalled();
  });

  it.each([OLD, 'token-1', 'token-2'])(
    'should end every token of the session when logging out with %s',
    async (token) => {
      mockStrictApi();
      await renewSession(OLD);
      await vi.advanceTimersByTimeAsync(14 * MINUTE);
      await renewSession('token-1');

      await revokeSession(token);

      // Só o mais recente ainda vale na API
      expect(logout).toHaveBeenCalledExactlyOnceWith('token-2');
      for (const known of [OLD, 'token-1', 'token-2']) {
        expect(isSessionEnded(known)).toBe(true);
        await expect(renewSession(known)).resolves.toEqual(REJECTED);
      }
      expect(refreshTokens).toHaveBeenCalledTimes(2);
    },
  );

  it('should revoke the new token when a renewal is in progress', async () => {
    const { promise, resolve } = createDeferred<AuthTokens>();
    refreshTokens.mockReturnValue(promise);

    const renewal = renewSession(OLD);
    const revocation = revokeSession(OLD);
    await vi.advanceTimersByTimeAsync(0);
    expect(logout).not.toHaveBeenCalled();
    resolve(TOKENS);

    await expect(renewal).resolves.toEqual(REJECTED);
    await revocation;
    expect(logout).toHaveBeenCalledExactlyOnceWith(NEW);
    expect(isSessionEnded(OLD)).toBe(true);
    expect(isSessionEnded(NEW)).toBe(true);
  });

  it('should revoke the new token even if it arrives after the wait', async () => {
    const { promise, resolve } = createDeferred<AuthTokens>();
    refreshTokens.mockReturnValue(promise);
    const renewal = renewSession(OLD);
    const revocation = revokeSession(OLD);

    await vi.advanceTimersByTimeAsync(5 * SECOND);
    await expect(renewal).resolves.toEqual(REJECTED);
    await expect(revocation).resolves.toBeUndefined();
    expect(logout).not.toHaveBeenCalled();

    resolve(TOKENS);
    await vi.advanceTimersByTimeAsync(0);

    expect(logout).toHaveBeenCalledExactlyOnceWith(NEW);
    await expect(renewSession(OLD)).resolves.toEqual(REJECTED);
    await expect(renewSession(NEW)).resolves.toEqual(REJECTED);
    expect(refreshTokens).toHaveBeenCalledTimes(1);
  });

  it('should revoke the known token when the renewal in progress fails', async () => {
    const { promise, resolve } = createDeferred<void>();
    refreshTokens.mockImplementation(async () => {
      await promise;
      throw new ApiError(503, 'Sem conexão');
    });
    void renewSession(OLD);
    const revocation = revokeSession(OLD);

    resolve();
    await revocation;

    expect(logout).toHaveBeenCalledExactlyOnceWith(OLD);
  });

  it('should not call the API for a session that is already over', async () => {
    refreshTokens.mockRejectedValue(new ApiError(401, 'Inválido'));
    await renewSession(OLD);
    await revokeSession(OLD);
    expect(logout).not.toHaveBeenCalled();

    await revokeSession('outro');
    await revokeSession('outro');
    expect(logout).toHaveBeenCalledExactlyOnceWith('outro');
  });

  it.each([
    ['fails', () => Promise.reject(new ApiError(503, 'Sem conexão'))],
    ['does not answer', () => new Promise<void>(() => {})],
  ])('should end the session here even if the API %s', async (_, respond) => {
    logout.mockImplementation(respond);

    const revocation = revokeSession(OLD);
    await vi.advanceTimersByTimeAsync(5 * SECOND);

    await expect(revocation).resolves.toBeUndefined();
    await expect(renewSession(OLD)).resolves.toEqual(REJECTED);
  });
});

describe('memory', () => {
  it('should remember a session for 7 days', async () => {
    await revokeSession(OLD);

    // A limpeza acontece quando outro token é guardado
    await vi.advanceTimersByTimeAsync(7 * DAY - 1);
    await revokeSession('a');
    expect(isSessionEnded(OLD)).toBe(true);

    await vi.advanceTimersByTimeAsync(1);
    await revokeSession('b');
    expect(isSessionEnded(OLD)).toBe(false);
    expect(getSessionStore()?.size).toBe(2);
  });

  it('should forget after 15 minutes a token that the API never accepted', async () => {
    refreshTokens.mockRejectedValue(new ApiError(401, 'Inválido'));
    await renewSession('inventado');

    await vi.advanceTimersByTimeAsync(15 * MINUTE - 1);
    expect(isSessionEnded('inventado')).toBe(true);

    await vi.advanceTimersByTimeAsync(1);
    expect(isSessionEnded('inventado')).toBe(false);
    expect(getSessionStore()?.size).toBe(0);
  });

  it('should forget the oldest tokens above 100,000', async () => {
    const store = getSessionStore()!;
    await revokeSession('primeiro');
    await revokeSession('segundo');
    // Preenche direto, sem calcular 100 mil hashes
    const expiresAt = Date.now() + DAY;
    for (let index = store.size; index < 99_999; index++) {
      store.set(`outro-${index}`, { session: {}, expiresAt });
    }

    await revokeSession('cabe');
    expect(store.size).toBe(100_000);
    expect(isSessionEnded('primeiro')).toBe(true);

    await revokeSession('excede');
    expect(store.size).toBe(100_000);
    expect(isSessionEnded('primeiro')).toBe(false);
    expect(isSessionEnded('segundo')).toBe(true);
    expect(isSessionEnded('excede')).toBe(true);
  });

  it('should not keep tokens that were already exchanged', async () => {
    refreshTokens.mockResolvedValue(TOKENS);

    await renewSession(OLD);

    const memory = inspect(getSessionStore(), { depth: null });
    expect(memory).toContain(NEW);
    expect(memory).not.toContain(OLD);
  });

  it('should not keep any token after the logout', async () => {
    refreshTokens.mockResolvedValue(TOKENS);
    await renewSession(OLD);

    await revokeSession(OLD);

    const memory = inspect(getSessionStore(), { depth: null });
    expect(memory).not.toContain(NEW);
    expect(memory).not.toContain(TOKENS.accessToken);
  });
});

describe('logs', () => {
  it.each([
    new ApiError(502, 'Resposta inválida', {
      cause: new SyntaxError(`Unexpected token in "${NEW}"`),
    }),
    new Error(`Falha com ${OLD} e ${NEW}`),
  ])('should record the failure without the tokens: %s', async (error) => {
    refreshTokens.mockRejectedValue(error);
    logout.mockRejectedValue(error);

    await renewSession(OLD);
    await revokeSession(OLD);

    expect(console.error).toHaveBeenCalledTimes(2);
    expect(getLogs()).toContain('Falha ao renovar a sessão');
    expect(getLogs()).toContain('Falha ao encerrar a sessão na API');
    expect(getLogs()).not.toContain(OLD);
    expect(getLogs()).not.toContain(NEW);
  });
});
