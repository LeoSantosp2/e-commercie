// @vitest-environment node
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminCategoriesContainer } from '@/containers/admin-categories';
import { AdminEmployeesContainer } from '@/containers/admin-employees';
import { AdminProductsContainer } from '@/containers/admin-products';
import { ProductListContainer } from '@/containers/admin-products/product-list';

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

/**
 * Lidos da pasta: uma página ou um layout novo entra nestes testes sem mudar o
 * arquivo. Cada um é aberto sozinho, porque um não protege o outro.
 */
const ROUTES = readdirSync(ADMIN_PATH, { recursive: true, encoding: 'utf8' })
  .map((path) => path.replaceAll('\\', '/'))
  .filter((path) => /(^|\/)(page|layout)\.[jt]sx?$/.test(path));
/** A única página aberta a quem não é funcionário. */
const PUBLIC_PAGE = 'login/page.tsx';
/** Envolve também o login. Por isso, não pode ter conteúdo próprio. */
const ROOT_LAYOUT = 'layout.tsx';
const CHILDREN = 'Conteúdo da página';

async function openRoute(path: string) {
  const { default: Route } = await import(
    /* @vite-ignore */ `${ADMIN_PATH}${path}`
  );

  return Route({
    children: CHILDREN,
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

it('should find the pages and the layouts of the folder', () => {
  expect(ROUTES).toEqual(
    expect.arrayContaining([
      'page.tsx',
      PUBLIC_PAGE,
      ROOT_LAYOUT,
      'funcionarios/page.tsx',
      'produtos/page.tsx',
      'produtos/layout.tsx',
    ]),
  );
});

it('should add nothing to the page on the layout open to everyone', async () => {
  expect(await openRoute(ROOT_LAYOUT)).toBe(CHILDREN);
});

describe.each(
  ROUTES.filter((path) => ![PUBLIC_PAGE, ROOT_LAYOUT].includes(path)),
)('src/app/admin/%s', (path) => {
  it('should send a visitor to the login, before any API call', async () => {
    const { fetchMock } = mockApi(() => jsonResponse(buildEmployee()));

    await expect(catchRedirect(openRoute(path))).resolves.toMatchObject({
      url: '/admin/login',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should send a customer to the login, loading nothing else', async () => {
    openEmployeeSession();
    const { getPaths } = mockApi(() =>
      errorResponse(404, 'Funcionário não encontrado'),
    );

    await expect(catchRedirect(openRoute(path))).resolves.toMatchObject({
      url: '/admin/login',
    });
    expect(getPaths()).toEqual(ROLE_CHECK);
  });

  it('should not open when the API cannot confirm the role', async () => {
    openEmployeeSession();
    const { getPaths } = mockApi(() => errorResponse(500, 'Fora do ar'));

    await expect(openRoute(path)).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
    });
    expect(getPaths()).toEqual(ROLE_CHECK);
  });
});

describe('employee', () => {
  beforeEach(() => {
    openEmployeeSession();
    mockApi(() => jsonResponse(buildEmployee()));
  });

  it('should open the categories', async () => {
    await expect(openRoute('categorias/page.tsx')).resolves.toMatchObject({
      type: AdminCategoriesContainer,
    });
  });

  it('should open the registration of employees', async () => {
    await expect(openRoute('funcionarios/page.tsx')).resolves.toMatchObject({
      type: AdminEmployeesContainer,
    });
  });

  it('should open the products, on the layout and on the page', async () => {
    await expect(openRoute('produtos/layout.tsx')).resolves.toMatchObject({
      type: AdminProductsContainer,
      props: { children: CHILDREN },
    });
    await expect(openRoute('produtos/page.tsx')).resolves.toMatchObject({
      type: ProductListContainer,
    });
  });

  it.each(['page.tsx', PUBLIC_PAGE])(
    'should go from %s to the products',
    async (path) => {
      await expect(catchRedirect(openRoute(path))).resolves.toMatchObject({
        url: '/admin/produtos',
      });
    },
  );
});
