// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { findCustomer } from '@/services/customers';
import { loadCustomer } from '@/utils/load-customer';

import { buildAccessToken } from '../helpers/access-token';
import { buildCustomer, uuid } from '../helpers/factories';
import { catchRedirect } from '../helpers/redirect';
import { cookieStore, openSession, resetSessions } from '../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('@/services/customers');

const TOKEN = buildAccessToken({ sub: uuid(200) });

beforeEach(() => {
  resetSessions();
  openSession('refresh-1', TOKEN);
});

describe('loadCustomer', () => {
  it.each([{ found: buildCustomer() }, { found: null }])(
    'should return what the API has for the user of the token',
    async ({ found }) => {
      vi.mocked(findCustomer).mockResolvedValue(found);

      await expect(loadCustomer()).resolves.toEqual({ customer: found });
      expect(findCustomer).toHaveBeenCalledExactlyOnceWith(uuid(200), TOKEN);
    },
  );

  describe.each([
    {
      destination: undefined,
      visitorUrl: '/login',
      refusedUrl: '/login',
    },
    {
      destination: '/finalizar-compra' as const,
      visitorUrl: '/login?destino=/finalizar-compra',
      refusedUrl: '/login?destino=/finalizar-compra&sessao=recusada',
    },
  ])(
    'with the destination $destination',
    ({ destination, visitorUrl, refusedUrl }) => {
      it('should send a visitor to the login, without calling the API', async () => {
        resetSessions();

        await expect(
          catchRedirect(loadCustomer(destination)),
        ).resolves.toMatchObject({ url: visitorUrl });
        expect(findCustomer).not.toHaveBeenCalled();
      });

      it('should go to the login when the API refuses the session', async () => {
        vi.mocked(findCustomer).mockRejectedValue(
          new ApiError(401, 'Token inválido'),
        );

        await expect(
          catchRedirect(loadCustomer(destination)),
        ).resolves.toMatchObject({ url: refusedUrl });
      });
    },
  );

  it.each([403, 429, 500, 503])(
    'should reject, without leaving the page, when the API fails with %i',
    async (status) => {
      const error = new ApiError(status, 'Falha');
      vi.mocked(findCustomer).mockRejectedValue(error);

      await expect(loadCustomer('/finalizar-compra')).rejects.toBe(error);
    },
  );

  it('should reject when the session could not be renewed', async () => {
    cookieStore.delete('access_token');

    await expect(loadCustomer('/finalizar-compra')).rejects.toMatchObject({
      status: 503,
    });
    expect(findCustomer).not.toHaveBeenCalled();
  });
});
