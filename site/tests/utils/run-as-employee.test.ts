// @vitest-environment node
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { findEmployee } from '@/services/employees';
import { refreshPages, runAsEmployee } from '@/utils/run-as-employee';

import { buildAccessToken } from '../helpers/access-token';
import { buildEmployee, uuid } from '../helpers/factories';
import { catchRedirect } from '../helpers/redirect';
import { openSession, resetSessions } from '../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/services/employees');

const TOKEN = buildAccessToken({ sub: uuid(500) });
const FIELDS = [{ name: 'price', error: 'Digite um preço.' }];

const operation = vi.fn<(accessToken?: string) => Promise<unknown>>();
const run = () => runAsEmployee(operation, FIELDS, 'Falha ao salvar');

beforeEach(() => {
  resetSessions();
  openSession('refresh-1', TOKEN);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.mocked(findEmployee).mockResolvedValue(buildEmployee());
});

describe('refreshPages', () => {
  it('should drop every page, including the ones of the store', () => {
    refreshPages();

    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/', 'layout');
  });
});

describe('runAsEmployee', () => {
  it('should give the token to the operation and return its result', async () => {
    const result = { status: 'has-products', productCount: 2 };
    operation.mockResolvedValue(result);

    await expect(run()).resolves.toBe(result);

    expect(operation).toHaveBeenCalledExactlyOnceWith(TOKEN);
    // Só a operação sabe se algo mudou
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    ['visitor', () => resetSessions()],
    ['customer', () => vi.mocked(findEmployee).mockResolvedValue(null)],
  ])('should send a %s to the login without running', async (_, prepare) => {
    prepare();

    await expect(catchRedirect(run())).resolves.toMatchObject({
      url: '/admin/login',
    });
    expect(operation).not.toHaveBeenCalled();
  });

  it('should not run when the API cannot confirm the role', async () => {
    vi.mocked(findEmployee).mockRejectedValue(new ApiError(503, 'Fora do ar'));

    await expect(run()).resolves.toEqual({
      status: 'failed',
      message: 'Fora do ar',
    });
    expect(operation).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([401, 403])(
    'should go to the login when the operation gets %i',
    async (status) => {
      operation.mockRejectedValue(new ApiError(status, 'Acesso negado'));

      await expect(catchRedirect(run())).resolves.toMatchObject({
        url: '/admin/login',
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it('should refresh the pages when something is gone', async () => {
    operation.mockRejectedValue(new ApiError(404, 'Categoria não encontrada'));

    await expect(run()).resolves.toEqual({ status: 'not-found' });
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/', 'layout');
  });

  it('should mark the given fields when the API rejects them', async () => {
    operation.mockRejectedValue(
      new ApiError(400, 'Erro de validação', {
        details: [
          { code: 'too_small', path: ['price'], message: 'Inválido' },
          { code: 'too_small', path: ['name'], message: 'Inválido' },
        ],
      }),
    );

    await expect(run()).resolves.toEqual({
      status: 'invalid',
      errors: { price: 'Digite um preço.' },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('should report and log an API that is down, without refreshing', async () => {
    operation.mockRejectedValue(new ApiError(500, 'Erro interno'));

    await expect(run()).resolves.toEqual({
      status: 'failed',
      message: 'Erro interno',
    });
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      'Falha ao salvar: 500 Erro interno',
    );
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('should let through a redirect and errors from outside the API', async () => {
    operation.mockImplementationOnce(async () => redirect('/outra'));
    await expect(catchRedirect(run())).resolves.toMatchObject({
      url: '/outra',
    });

    operation.mockRejectedValue(new Error('bug'));
    await expect(run()).rejects.toThrow('bug');
  });
});
