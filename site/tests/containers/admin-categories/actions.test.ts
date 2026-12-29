// @vitest-environment node
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addCategory,
  removeCategory,
  renameCategory,
} from '@/containers/admin-categories/actions';
import { ApiError } from '@/services/api';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '@/services/categories';
import { findEmployee } from '@/services/employees';
import { countProducts } from '@/services/products';

import { buildAccessToken } from '../../helpers/access-token';
import { buildCategory, buildEmployee, uuid } from '../../helpers/factories';
import { catchRedirect } from '../../helpers/redirect';
import { openSession, resetSessions } from '../../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/services/categories');
vi.mock('@/services/employees');
vi.mock('@/services/products');

const TOKEN = buildAccessToken({ sub: uuid(500) });
const PANTS = buildCategory({ id: uuid(901), name: 'Calças' });
const SHIRTS = buildCategory({ id: uuid(902), name: 'Camisetas' });

const SUCCESS = { status: 'success' };
const NOT_FOUND = { status: 'not-found' };
const EMPTY = {
  status: 'invalid',
  errors: { name: 'Digite o nome da categoria.' },
};
const TAKEN = {
  status: 'invalid',
  errors: { name: 'Já existe uma categoria com esse nome.' },
};

const NOT_NAMES = [undefined, null, 1, ['Vestidos'], { name: 'Vestidos' }];
const EMPTY_NAMES = ['', '   ', '\u0301', ' \u0303 '];
const NOT_IDS = [undefined, null, 1, '', 'x', `${uuid(901)}/x`, [uuid(901)]];

/** O acesso está em admin-actions-access.test.ts: aqui, é um funcionário. */
beforeEach(() => {
  resetSessions();
  openSession('refresh-1', TOKEN);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.mocked(findEmployee).mockResolvedValue(buildEmployee());
  vi.mocked(listCategories).mockResolvedValue([PANTS, SHIRTS]);
  vi.mocked(createCategory).mockResolvedValue();
  vi.mocked(updateCategory).mockResolvedValue();
  vi.mocked(deleteCategory).mockResolvedValue();
});

function expectNothingWritten() {
  expect(createCategory).not.toHaveBeenCalled();
  expect(updateCategory).not.toHaveBeenCalled();
  expect(deleteCategory).not.toHaveBeenCalled();
}

/** Descarta também as páginas da loja que o navegador guardou. */
const expectRefresh = () =>
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/', 'layout');

describe('addCategory', () => {
  it('should create with the trimmed name and the token of the employee', async () => {
    vi.mocked(createCategory).mockImplementation(async () => {
      // Antes disso, a página buscaria a lista antiga
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    await expect(addCategory('  Vestidos ')).resolves.toStrictEqual(SUCCESS);

    expect(createCategory).toHaveBeenCalledExactlyOnceWith('Vestidos', TOKEN);
    expectRefresh();
  });

  it.each([...NOT_NAMES, ...EMPTY_NAMES])(
    'should refuse %j as a name',
    async (name) => {
      await expect(addCategory(name)).resolves.toEqual(EMPTY);
      expectNothingWritten();
    },
  );

  it.each(['Calças', 'calcas', ' CALÇAS '])(
    'should refuse %j when the API already has "Calças"',
    async (name) => {
      await expect(addCategory(name)).resolves.toEqual(TAKEN);

      expectNothingWritten();
      // A página aberta pode ainda não mostrar a categoria repetida
      expectRefresh();
    },
  );
});

describe('renameCategory', () => {
  it('should rename with the trimmed name and the token of the employee', async () => {
    await expect(renameCategory(PANTS.id, ' Jeans ')).resolves.toStrictEqual(
      SUCCESS,
    );

    expect(updateCategory).toHaveBeenCalledExactlyOnceWith(
      PANTS.id,
      'Jeans',
      TOKEN,
    );
    expectRefresh();
  });

  it('should accept the name of the category itself', async () => {
    await expect(renameCategory(PANTS.id, 'CALCAS')).resolves.toEqual(SUCCESS);
    expect(updateCategory).toHaveBeenCalledTimes(1);
  });

  it('should refuse the name of another category', async () => {
    await expect(renameCategory(PANTS.id, 'camisetas')).resolves.toEqual(TAKEN);
    expectNothingWritten();
  });

  it.each([...NOT_NAMES, ...EMPTY_NAMES])(
    'should refuse %j as a name',
    async (name) => {
      await expect(renameCategory(PANTS.id, name)).resolves.toEqual(EMPTY);
      expectNothingWritten();
    },
  );

  it.each(NOT_IDS)('should not call the API with the id %j', async (id) => {
    await expect(renameCategory(id, 'Jeans')).resolves.toEqual(NOT_FOUND);
    expect(listCategories).not.toHaveBeenCalled();
    expectNothingWritten();
  });
});

describe('removeCategory', () => {
  it('should delete with the token of the employee', async () => {
    await expect(removeCategory(PANTS.id)).resolves.toStrictEqual(SUCCESS);

    expect(deleteCategory).toHaveBeenCalledExactlyOnceWith(PANTS.id, TOKEN);
    expect(countProducts).not.toHaveBeenCalled();
    expectRefresh();
  });

  it.each(NOT_IDS)('should not call the API with the id %j', async (id) => {
    await expect(removeCategory(id)).resolves.toEqual(NOT_FOUND);
    expectNothingWritten();
  });

  describe('refused with 400', () => {
    const MESSAGE =
      'Não é possível excluir uma categoria que possui produtos vinculados';

    beforeEach(() => {
      vi.mocked(deleteCategory).mockRejectedValue(new ApiError(400, MESSAGE));
    });

    it('should tell how many products it has now', async () => {
      vi.mocked(countProducts).mockResolvedValue(3);

      await expect(removeCategory(PANTS.id)).resolves.toStrictEqual({
        status: 'has-products',
        productCount: 3,
      });
      expect(countProducts).toHaveBeenCalledExactlyOnceWith(PANTS.id);
      expectRefresh();
    });

    it('should be a failure when it has no products', async () => {
      vi.mocked(countProducts).mockResolvedValue(0);

      await expect(removeCategory(PANTS.id)).resolves.toEqual({
        status: 'failed',
        message: MESSAGE,
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    it('should be a failure when the count fails', async () => {
      vi.mocked(countProducts).mockRejectedValue(
        new ApiError(503, 'Sem conexão'),
      );

      await expect(removeCategory(PANTS.id)).resolves.toEqual({
        status: 'failed',
        message: 'Sem conexão',
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    });
  });
});

describe.each([
  {
    name: 'addCategory',
    run: () => addCategory('Vestidos'),
    write: createCategory,
  },
  {
    name: 'renameCategory',
    run: () => renameCategory(PANTS.id, 'Jeans'),
    write: updateCategory,
  },
  {
    name: 'removeCategory',
    run: () => removeCategory(PANTS.id),
    write: deleteCategory,
  },
])('$name, when the API fails', ({ run, write }) => {
  // A sessão terminou ou o papel mudou depois da confirmação
  it.each([401, 403])('should go to the login on %i', async (status) => {
    vi.mocked(write).mockRejectedValue(new ApiError(status, 'Acesso negado'));

    await expect(catchRedirect(run())).resolves.toMatchObject({
      url: '/admin/login',
    });
  });

  it('should refresh the list when the category is gone', async () => {
    vi.mocked(write).mockRejectedValue(
      new ApiError(404, 'Categoria não encontrada'),
    );

    await expect(run()).resolves.toEqual(NOT_FOUND);
    expectRefresh();
  });

  // Uma atualização falharia também, e o que foi digitado se perderia
  it.each([429, 500, 503])(
    'should report the status %i without refreshing the page',
    async (status) => {
      vi.mocked(write).mockRejectedValue(new ApiError(status, 'Mensagem'));

      await expect(run()).resolves.toEqual({
        status: 'failed',
        message: 'Mensagem',
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it('should report that the role could not be confirmed', async () => {
    vi.mocked(findEmployee).mockRejectedValue(new ApiError(503, 'Fora do ar'));

    await expect(run()).resolves.toEqual({
      status: 'failed',
      message: 'Fora do ar',
    });
    expectNothingWritten();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('should rethrow errors that did not come from the API', async () => {
    vi.mocked(write).mockRejectedValue(new Error('bug'));

    await expect(run()).rejects.toThrow('bug');
  });
});

it.each([
  { name: 'addCategory', run: () => addCategory('Vestidos') },
  { name: 'renameCategory', run: () => renameCategory(PANTS.id, 'Jeans') },
])(
  '$name should write nothing when the current names cannot be checked',
  async ({ run }) => {
    vi.mocked(listCategories).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(run()).resolves.toEqual({
      status: 'failed',
      message: 'Falha',
    });
    expectNothingWritten();
    expect(revalidatePath).not.toHaveBeenCalled();
  },
);

it('should mark the field when the API rejects the name', async () => {
  vi.mocked(createCategory).mockRejectedValue(
    new ApiError(400, 'Erro de validação', {
      details: [{ code: 'too_small', path: ['name'], message: 'Inválido' }],
    }),
  );

  await expect(addCategory('Vestidos')).resolves.toEqual(EMPTY);
});
