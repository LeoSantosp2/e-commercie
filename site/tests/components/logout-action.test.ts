// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { logoutCustomer } from '@/components/header/actions';
import { ApiError } from '@/services/api';
import { logout } from '@/services/auth';

import { getCookies, openSession, resetSessions } from '../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('@/services/auth');

describe('logoutCustomer', () => {
  beforeEach(() => {
    resetSessions();
    openSession('refresh-1');
  });

  it('should end the session here and in the API, returning nothing', async () => {
    vi.mocked(logout).mockResolvedValue();

    await expect(logoutCustomer()).resolves.toBeUndefined();

    expect(getCookies()).toEqual([]);
    expect(logout).toHaveBeenCalledExactlyOnceWith('refresh-1');
  });

  it('should log out even if the API is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(logout).mockRejectedValue(new ApiError(503, 'Fora do ar'));

    await expect(logoutCustomer()).resolves.toBeUndefined();

    expect(getCookies()).toEqual([]);
  });
});
