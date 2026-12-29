// @vitest-environment node
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminCategoriesContainer } from '@/containers/admin-categories';

import { errorResponse, jsonResponse, mockApi } from '../helpers/api';
import { buildAccessToken } from '../helpers/access-token';
import { buildEmployee, uuid } from '../helpers/factories';
import { catchRedirect } from '../helpers/redirect';
import { openSession, resetSessions } from '../helpers/session';

// Só os cookies e a API são simulados: a verificação de acesso é a de verdade
vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});

const ADMIN_PATH = fileURLToPath(
  new URL('../../src/app/admin/', import.meta.url),
).replaceAll('\\', '/');

/** Lidas da pasta: uma página nova entra nestes testes sem mudar o arquivo. */
const PAGES = readdirSync(ADMIN_PATH, { recursive: true, encoding: 'utf8' })
  .map((path) => path.replaceAll('\\', '/'))
  .filter((path) => /(^|\/)page\.[jt]sx?$/.test(path));
/** A única aberta a quem não é funcionário. */
const PUBLIC_PAGE = 'login/page.tsx';

async function openPage(path: string) {
  const { default: Page } = await import(
    /* @vite-ignore */ `${ADMIN_PATH}${path}`
  );

  return Page({
    params: Promise.resolve({ id: uuid(1) }),
    searchParams: Promise.resolve({}),
  });
}

const openEmployeeSession = () =>
  openSession('refresh-1', buildAccessToken({ sub: uuid(500) }));
const ROLE_CHECK = [`/api/users/employees/${uuid(500)}`];

beforeEach(() => {
  resetSessions();
});

it('should find the pages of the folder', () => {
  expect(PAGES).toEqual(
    expect.arrayContaining(['page.tsx', PUBLIC_PAGE, 'produtos/page.tsx']),
  );
});

describe.each(PAGES.filter((path) => path !== PUBLIC_PAGE))(
  'src/app/admin/%s',
  (path) => {
    it('should send a visitor to the login, before any API call', async () => {
      const { fetchMock } = mockApi(() => jsonResponse(buildEmployee()));

      await expect(catchRedirect(openPage(path))).resolves.toMatchObject({
        url: '/admin/login',
      });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('should send a customer to the login, loading nothing else', async () => {
      openEmployeeSession();
      const { getPaths } = mockApi(() =>
        errorResponse(404, 'Funcionário não encontrado'),
      );

      await expect(catchRedirect(openPage(path))).resolves.toMatchObject({
        url: '/admin/login',
      });
      expect(getPaths()).toEqual(ROLE_CHECK);
    });

    it('should not open when the API cannot confirm the role', async () => {
      openEmployeeSession();
      const { getPaths } = mockApi(() => errorResponse(500, 'Fora do ar'));

      await expect(openPage(path)).rejects.toMatchObject({
        name: 'ApiError',
        status: 500,
      });
      expect(getPaths()).toEqual(ROLE_CHECK);
    });
  },
);

describe('employee', () => {
  beforeEach(() => {
    openEmployeeSession();
    mockApi(() => jsonResponse(buildEmployee()));
  });

  it('should open the categories', async () => {
    await expect(openPage('categorias/page.tsx')).resolves.toMatchObject({
      type: AdminCategoriesContainer,
    });
  });

  it.each(['page.tsx', PUBLIC_PAGE])(
    'should go from %s to the products',
    async (path) => {
      await expect(catchRedirect(openPage(path))).resolves.toMatchObject({
        url: '/admin/produtos',
      });
    },
  );
});
