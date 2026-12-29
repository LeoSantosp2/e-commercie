// @vitest-environment node
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { addProduct } from '@/containers/admin-products/actions';
import { ApiError } from '@/services/api';
import { findEmployee } from '@/services/employees';
import { createProduct } from '@/services/products';

import { buildAccessToken } from '../../helpers/access-token';
import { buildEmployee, uuid } from '../../helpers/factories';
import { catchRedirect } from '../../helpers/redirect';
import { openSession, resetSessions } from '../../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/services/employees');
vi.mock('@/services/products');

const TOKEN = buildAccessToken({ sub: uuid(500) });
const INPUT = {
  name: ' Camiseta básica ',
  description: 'Camiseta de algodão\ncom gola redonda ',
  categoryId: uuid(900),
  price: '5990',
  stocks: { P: '10', M: '', G: '0', GG: '3' },
};
const ALL_ERRORS = {
  name: 'Digite o nome do produto.',
  description: 'Escreva uma descrição.',
  categoryId: 'Escolha uma categoria.',
  price: 'Digite um preço maior que zero.',
  stocks: 'Digite a quantidade de pelo menos um tamanho.',
};

beforeEach(() => {
  resetSessions();
  openSession('refresh-1', TOKEN);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.mocked(findEmployee).mockResolvedValue(buildEmployee());
  vi.mocked(createProduct).mockResolvedValue();
});

/** Descarta também as páginas da loja que o navegador guardou. */
const expectRefresh = () =>
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/', 'layout');

describe('addProduct', () => {
  it('should create the product with the token, then refresh', async () => {
    vi.mocked(createProduct).mockImplementation(async () => {
      // Antes disso, a loja buscaria a lista antiga
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    await expect(addProduct(INPUT)).resolves.toStrictEqual({
      status: 'success',
    });

    expect(createProduct).toHaveBeenCalledExactlyOnceWith(
      {
        name: 'Camiseta básica',
        description: 'Camiseta de algodão\ncom gola redonda',
        categoryId: uuid(900),
        price: 5990,
        stocks: [
          { size: 'P', quantity: 10 },
          { size: 'M', quantity: 0 },
          { size: 'G', quantity: 0 },
          { size: 'GG', quantity: 3 },
        ],
      },
      TOKEN,
    );
    expectRefresh();
  });

  it('should not send anything that is not a field', async () => {
    await addProduct({ ...INPUT, id: uuid(1), createdAt: 'x' });

    expect(
      Object.keys(vi.mocked(createProduct).mock.calls[0][0]).sort(),
    ).toEqual(['categoryId', 'description', 'name', 'price', 'stocks']);
  });

  it.each([undefined, null, 1, 'texto', [], [INPUT], {}, { stocks: 'P' }])(
    'should refuse %j without calling the API',
    async (input) => {
      await expect(addProduct(input)).resolves.toEqual({
        status: 'invalid',
        errors: ALL_ERRORS,
      });
      expect(createProduct).not.toHaveBeenCalled();
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['name', { name: '  ' }],
    ['description', { description: 1 }],
    ['categoryId', { categoryId: '../categories' }],
    ['price', { price: 5990 }],
    ['price', { price: '-5990' }],
    ['stocks', { stocks: { P: '', M: ' ' } }],
    ['stocks', { stocks: { P: '1', M: '-1' } }],
  ] as const)(
    'should refuse only the %s with %j, without calling the API',
    async (name, changes) => {
      await expect(addProduct({ ...INPUT, ...changes })).resolves.toEqual({
        status: 'invalid',
        errors: { [name]: ALL_ERRORS[name] },
      });
      expect(createProduct).not.toHaveBeenCalled();
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['visitor', () => resetSessions()],
    ['customer', () => vi.mocked(findEmployee).mockResolvedValue(null)],
  ])('should send a %s to the login without creating', async (_, prepare) => {
    prepare();

    await expect(catchRedirect(addProduct(INPUT))).resolves.toMatchObject({
      url: '/admin/login',
    });
    expect(createProduct).not.toHaveBeenCalled();
  });

  it('should mark the fields that the API rejected', async () => {
    vi.mocked(createProduct).mockRejectedValue(
      new ApiError(400, 'Erro de validação', {
        details: [
          { code: 'too_big', path: ['price'], message: 'Inválido' },
          {
            code: 'too_big',
            path: ['stocks', 0, 'quantity'],
            message: 'Inválido',
          },
        ],
      }),
    );

    await expect(addProduct(INPUT)).resolves.toEqual({
      status: 'invalid',
      errors: { price: ALL_ERRORS.price, stocks: ALL_ERRORS.stocks },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  // A sessão terminou ou o papel mudou depois da confirmação
  it.each([401, 403])('should go to the login on %i', async (status) => {
    vi.mocked(createProduct).mockRejectedValue(
      new ApiError(status, 'Acesso negado'),
    );

    await expect(catchRedirect(addProduct(INPUT))).resolves.toMatchObject({
      url: '/admin/login',
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('should refresh the categories when the chosen one is gone', async () => {
    vi.mocked(createProduct).mockRejectedValue(
      new ApiError(404, 'Categoria não encontrada'),
    );

    await expect(addProduct(INPUT)).resolves.toEqual({ status: 'not-found' });
    expectRefresh();
  });

  // Uma atualização falharia também, e o que foi digitado se perderia. O 503 é
  // também o de uma API inacessível
  it.each([400, 429, 500, 503])(
    'should report the status %i without refreshing the page',
    async (status) => {
      vi.mocked(createProduct).mockRejectedValue(
        new ApiError(status, 'Mensagem'),
      );

      await expect(addProduct(INPUT)).resolves.toEqual({
        status: 'failed',
        message: 'Mensagem',
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it('should say in the log which operation failed', async () => {
    vi.mocked(createProduct).mockRejectedValue(new ApiError(500, 'Erro'));

    await addProduct(INPUT);

    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      'Falha ao cadastrar o produto: 500 Erro',
    );
  });

  it('should rethrow errors that did not come from the API', async () => {
    vi.mocked(createProduct).mockRejectedValue(new Error('bug'));

    await expect(addProduct(INPUT)).rejects.toThrow('bug');
  });
});
