// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadReviewer } from '@/containers/product/load-reviewer';
import { ApiError } from '@/services/api';
import { findCustomer } from '@/services/customers';

import { buildAccessToken } from '../../helpers/access-token';
import { PRODUCT_DESTINATION } from '../../helpers/destinations';
import { buildCustomer, uuid } from '../../helpers/factories';
import { cookieStore, openSession, resetSessions } from '../../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('@/services/customers');

const TOKEN = buildAccessToken({ sub: uuid(200) });
const load = () => loadReviewer(uuid(1));

beforeEach(() => {
  resetSessions();
  openSession('refresh-1', TOKEN);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('loadReviewer', () => {
  it('should recognize a customer, returning only the id', async () => {
    vi.mocked(findCustomer).mockResolvedValue(buildCustomer());

    // toStrictEqual: o token e os dados pessoais não fazem parte do resultado
    await expect(load()).resolves.toStrictEqual({
      status: 'customer',
      id: uuid(200),
    });
    expect(findCustomer).toHaveBeenCalledExactlyOnceWith(uuid(200), TOKEN);
  });

  it('should recognize a user who is not a customer', async () => {
    vi.mocked(findCustomer).mockResolvedValue(null);

    await expect(load()).resolves.toStrictEqual({ status: 'not-customer' });
  });

  it('should offer a visitor the login that comes back to the product', async () => {
    resetSessions();

    await expect(load()).resolves.toStrictEqual({
      status: 'visitor',
      loginPath: `/login?destino=${PRODUCT_DESTINATION}`,
    });
    expect(findCustomer).not.toHaveBeenCalled();
  });

  // Com os cookies ainda no navegador, o proxy não abriria o login comum
  it('should treat a rejected session as a visitor, telling the login', async () => {
    vi.mocked(findCustomer).mockRejectedValue(
      new ApiError(401, 'Token inválido'),
    );

    await expect(load()).resolves.toStrictEqual({
      status: 'visitor',
      loginPath: `/login?destino=${PRODUCT_DESTINATION}&sessao=recusada`,
    });
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each([403, 429, 500, 503])(
    'should not fail, only log, when the API answers %i',
    async (status) => {
      vi.mocked(findCustomer).mockRejectedValue(new ApiError(status, 'Falha'));

      await expect(load()).resolves.toStrictEqual({ status: 'unavailable' });
      expect(console.error).toHaveBeenCalledExactlyOnceWith(
        `Falha ao confirmar quem pode avaliar: ${status} Falha`,
      );
    },
  );

  it('should be unavailable when the session could not be renewed', async () => {
    cookieStore.delete('access_token');

    await expect(load()).resolves.toStrictEqual({ status: 'unavailable' });
    expect(findCustomer).not.toHaveBeenCalled();
  });

  it('should rethrow errors that did not come from the API', async () => {
    vi.mocked(findCustomer).mockRejectedValue(new Error('bug'));

    await expect(load()).rejects.toThrow('bug');
  });
});
