// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildAccessToken } from '../helpers/access-token';
import { errorResponse, jsonResponse, mockApi } from '../helpers/api';
import { buildEmployee, uuid } from '../helpers/factories';
import { buildFormData } from '../helpers/form-data';
import { catchRedirect } from '../helpers/redirect';
import { openSession, resetSessions } from '../helpers/session';

// Só os cookies, o cache e a API são simulados: a verificação é a de verdade
vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

type Action = (...args: unknown[]) => Promise<unknown>;

const SRC_PATH = fileURLToPath(
  new URL('../../src/', import.meta.url),
).replaceAll('\\', '/');

/** Código da administração: `app/admin`, `containers/admin-*` e outros. */
const ADMIN_FILES = readdirSync(SRC_PATH, { recursive: true, encoding: 'utf8' })
  .map((path) => path.replaceAll('\\', '/'))
  .filter((path) => /(^|\/)admin.*\.[jt]sx?$/.test(path))
  .map((path) => ({ path, code: readFileSync(SRC_PATH + path, 'utf8') }));

/** Lidas da pasta: uma action nova entra nestes testes sem mudar o arquivo. */
const ACTIONS = (
  await Promise.all(
    ADMIN_FILES.filter(({ code }) => /^['"]use server['"]/m.test(code)).map(
      async ({ path }) => {
        const actions: Record<string, Action> = await import(
          /* @vite-ignore */ SRC_PATH + path
        );

        return Object.entries(actions).map(([name, action]) => ({
          name,
          action,
        }));
      },
    ),
  )
).flat();

/** Abertas a todos: entrar, e encerrar a sessão de quem chama. */
const PUBLIC_ACTIONS = ['loginEmployee', 'logoutEmployee'];

const PRODUCT_INPUT = {
  name: 'Camiseta básica',
  description: 'Camiseta de algodão',
  categoryId: uuid(900),
  price: '5990',
  stocks: { P: '10' },
};

function buildUpload() {
  const data = new FormData();
  data.append('image', new File(['x'], 'azul.png', { type: 'image/png' }));

  return data;
}

/** Argumentos que passariam pela validação, para só o acesso impedir a action. */
const VALID_ARGS: Record<string, unknown[]> = {
  addEmployee: [
    buildFormData({
      name: 'Ana Lima',
      email: 'ana@empresa.com',
      password: 'senha1234',
      confirmPassword: 'senha1234',
    }),
  ],
  addProduct: [PRODUCT_INPUT],
  editProduct: [uuid(1), PRODUCT_INPUT],
  uploadImage: [uuid(1), buildUpload()],
};

const openUserSession = () =>
  openSession('refresh-1', buildAccessToken({ sub: uuid(500) }));
const ROLE_CHECK = [`/api/users/employees/${uuid(500)}`];

beforeEach(() => {
  resetSessions();
});

it('should find the actions of the admin', () => {
  expect(ACTIONS.map(({ name }) => name)).toEqual(
    expect.arrayContaining([
      ...PUBLIC_ACTIONS,
      'addEmployee',
      'addCategory',
      'renameCategory',
      'removeCategory',
      'addProduct',
      'openProduct',
      'editProduct',
      'removeProduct',
      'uploadImage',
      'removeImage',
      'refreshProducts',
    ]),
  );
});

it('should have no action inside a component, which this test cannot call', () => {
  const inline = ADMIN_FILES.filter(({ code }) =>
    /^[ \t]+['"]use server['"]/m.test(code),
  );

  expect(inline.map(({ path }) => path)).toEqual([]);
});

describe.each(ACTIONS.filter(({ name }) => !PUBLIC_ACTIONS.includes(name)))(
  '$name',
  ({ name, action }) => {
    // Com dados inválidos também: o acesso é verificado antes deles
    describe.each([
      { data: 'valid', args: VALID_ARGS[name] ?? [uuid(1), 'Vestidos'] },
      { data: 'missing', args: [] },
    ])('with $data data', ({ args }) => {
      it('should send a visitor to the login, before any API call', async () => {
        const { fetchMock } = mockApi(() => jsonResponse(buildEmployee()));

        await expect(catchRedirect(action(...args))).resolves.toMatchObject({
          url: '/admin/login',
        });
        expect(fetchMock).not.toHaveBeenCalled();
      });

      it('should send a customer to the login, doing nothing else', async () => {
        openUserSession();
        const { getPaths } = mockApi(() =>
          errorResponse(404, 'Funcionário não encontrado'),
        );

        await expect(catchRedirect(action(...args))).resolves.toMatchObject({
          url: '/admin/login',
        });
        expect(getPaths()).toEqual(ROLE_CHECK);
      });

      it('should do nothing when the API cannot confirm the role', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        openUserSession();
        const { getPaths } = mockApi(() => errorResponse(500, 'Fora do ar'));

        const [result] = await Promise.allSettled([action(...args)]);

        // Falhar ou devolver a falha: nunca um sucesso
        expect(result).not.toMatchObject({ value: { status: 'success' } });
        expect(getPaths()).toEqual(ROLE_CHECK);
      });
    });
  },
);
