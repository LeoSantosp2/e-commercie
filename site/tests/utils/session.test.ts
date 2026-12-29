// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { logout } from '@/services/auth';
import {
  endSession,
  getAccessToken,
  hasSession,
  saveSession,
} from '@/utils/session';
import { toSessionCookies } from '@/utils/session-cookies';
import { isSessionEnded } from '@/utils/session-renewal';

import {
  cookieStore,
  getCookies,
  openSession,
  resetSessions,
} from '../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('@/services/auth');

const TOKENS = { accessToken: 'access-123', refreshToken: 'refresh-456' };

beforeEach(() => {
  resetSessions();
  vi.mocked(logout).mockResolvedValue();
});

describe('hasSession', () => {
  it('should be true while there is a refresh token', async () => {
    await expect(hasSession()).resolves.toBe(false);

    openSession('refresh-1');
    await expect(hasSession()).resolves.toBe(true);

    // O cookie do access token expira antes, e a sessão continua
    cookieStore.delete('access_token');
    await expect(hasSession()).resolves.toBe(true);
  });

  it.each([
    { name: 'access_token', value: 'access-1' },
    { name: 'refresh_token', value: '' },
  ])('should be false with only $name="$value"', async (cookie) => {
    cookieStore.set(cookie);

    await expect(hasSession()).resolves.toBe(false);
  });
});

describe('getAccessToken', () => {
  it('should read only the access token', async () => {
    await expect(getAccessToken()).resolves.toBeUndefined();

    openSession('refresh-1', 'access-1');
    await expect(getAccessToken()).resolves.toBe('access-1');
  });
});

describe('saveSession', () => {
  it('should save both tokens as session cookies', async () => {
    await saveSession(TOKENS);

    expect(getCookies()).toEqual(toSessionCookies(TOKENS));
  });
});

describe('endSession', () => {
  it('should delete the cookies and revoke the token', async () => {
    openSession('refresh-1');

    await endSession();

    expect(getCookies()).toEqual([]);
    expect(logout).toHaveBeenCalledExactlyOnceWith('refresh-1');
    expect(isSessionEnded('refresh-1')).toBe(true);
  });

  it('should delete the cookies even if the API fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(logout).mockRejectedValue(new ApiError(503, 'Fora do ar'));
    openSession('refresh-1');

    await expect(endSession()).resolves.toBeUndefined();

    expect(getCookies()).toEqual([]);
  });

  it('should not call the API without a session', async () => {
    await endSession();

    expect(logout).not.toHaveBeenCalled();
  });
});
