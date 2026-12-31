// @vitest-environment node
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addProduct,
  editProduct,
  openProduct,
  refreshProducts,
  removeImage,
  removeProduct,
  uploadImage,
} from '@/containers/admin-products/actions';
import { ApiError } from '@/services/api';
import { findEmployee } from '@/services/employees';
import {
  createProduct,
  deleteImage,
  deleteProduct,
  getProduct,
  listProductImages,
  updateProduct,
  uploadProductImage,
} from '@/services/products';

import { buildAccessToken } from '../../helpers/access-token';
import {
  buildEmployee,
  buildImage,
  buildProduct,
  uuid,
} from '../../helpers/factories';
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
/** O que `INPUT` vira ao chegar à API. */
const SENT = {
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
  vi.mocked(createProduct).mockResolvedValue(uuid(1));
});

/** Descarta também as páginas da loja que o navegador guardou. */
const expectRefresh = () =>
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/', 'layout');

describe('addProduct', () => {
  it('should create the product with the token, then refresh', async () => {
    vi.mocked(createProduct).mockImplementation(async () => {
      // Antes disso, a loja buscaria a lista antiga
      expect(revalidatePath).not.toHaveBeenCalled();

      return uuid(1);
    });

    await expect(addProduct(INPUT)).resolves.toStrictEqual({
      status: 'success',
      id: uuid(1),
    });

    expect(createProduct).toHaveBeenCalledExactlyOnceWith(SENT, TOKEN);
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

const PHOTO = new File(['foto'], 'azul.png', { type: 'image/png' });

function buildUpload(image: File | string = PHOTO) {
  const data = new FormData();
  data.append('image', image);

  return data;
}

describe('openProduct', () => {
  it('should read the product and its images, changing nothing', async () => {
    const product = buildProduct();
    const images = [buildImage()];
    vi.mocked(getProduct).mockResolvedValue(product);
    vi.mocked(listProductImages).mockResolvedValue(images);

    await expect(openProduct(product.id)).resolves.toEqual({
      status: 'success',
      product,
      images,
    });

    expect(getProduct).toHaveBeenCalledExactlyOnceWith(product.id);
    expect(listProductImages).toHaveBeenCalledExactlyOnceWith(product.id);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  // Sem as fotos, salvar pareceria removê-las
  it('should fail when only the images cannot be read', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildProduct());
    vi.mocked(listProductImages).mockRejectedValue(
      new ApiError(503, 'Fora do ar'),
    );

    await expect(openProduct(uuid(1))).resolves.toEqual({
      status: 'failed',
      message: 'Fora do ar',
    });
  });

  it('should refresh the list when the product is gone', async () => {
    vi.mocked(getProduct).mockRejectedValue(
      new ApiError(404, 'Produto não encontrado'),
    );

    await expect(openProduct(uuid(1))).resolves.toEqual({
      status: 'not-found',
    });
    expectRefresh();
  });
});

describe('editProduct', () => {
  it('should save the product with the token, then refresh', async () => {
    vi.mocked(updateProduct).mockImplementation(async () => {
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    await expect(editProduct(uuid(1), INPUT)).resolves.toEqual({
      status: 'success',
    });

    expect(updateProduct).toHaveBeenCalledExactlyOnceWith(uuid(1), SENT, TOKEN);
    expectRefresh();
  });

  it('should refuse invalid values without calling the API', async () => {
    await expect(editProduct(uuid(1), {})).resolves.toEqual({
      status: 'invalid',
      errors: ALL_ERRORS,
    });
    expect(updateProduct).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('should mark the fields that the API rejected', async () => {
    vi.mocked(updateProduct).mockRejectedValue(
      new ApiError(400, 'Erro de validação', {
        details: [{ code: 'too_big', path: ['price'], message: 'Inválido' }],
      }),
    );

    await expect(editProduct(uuid(1), INPUT)).resolves.toEqual({
      status: 'invalid',
      errors: { price: ALL_ERRORS.price },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  // A API responde 404 nos dois casos
  describe('when the API answers 404', () => {
    beforeEach(() => {
      vi.mocked(updateProduct).mockRejectedValue(
        new ApiError(404, 'Não encontrado'),
      );
    });

    it('should blame the category if the product still exists', async () => {
      vi.mocked(getProduct).mockResolvedValue(buildProduct());

      await expect(editProduct(uuid(1), INPUT)).resolves.toEqual({
        status: 'category-not-found',
      });
      expect(getProduct).toHaveBeenCalledExactlyOnceWith(uuid(1));
      expectRefresh();
    });

    it('should say that the product is gone if it is', async () => {
      vi.mocked(getProduct).mockRejectedValue(
        new ApiError(404, 'Produto não encontrado'),
      );

      await expect(editProduct(uuid(1), INPUT)).resolves.toEqual({
        status: 'not-found',
      });
      expectRefresh();
    });

    it('should blame neither if it cannot tell', async () => {
      vi.mocked(getProduct).mockRejectedValue(new ApiError(503, 'Fora do ar'));

      await expect(editProduct(uuid(1), INPUT)).resolves.toEqual({
        status: 'failed',
        message: 'Fora do ar',
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    });
  });
});

describe('removeProduct', () => {
  it('should delete the product with the token, then refresh', async () => {
    vi.mocked(deleteProduct).mockImplementation(async () => {
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    await expect(removeProduct(uuid(1))).resolves.toEqual({
      status: 'success',
    });

    expect(deleteProduct).toHaveBeenCalledExactlyOnceWith(uuid(1), TOKEN);
    expectRefresh();
  });

  it('should refresh the list when the product is already gone', async () => {
    vi.mocked(deleteProduct).mockRejectedValue(
      new ApiError(404, 'Produto não encontrado'),
    );

    await expect(removeProduct(uuid(1))).resolves.toEqual({
      status: 'not-found',
    });
    expectRefresh();
  });
});

describe('uploadImage', () => {
  it('should send the photo with the token, leaving the refresh for later', async () => {
    await expect(uploadImage(uuid(1), buildUpload())).resolves.toEqual({
      status: 'success',
    });

    expect(uploadProductImage).toHaveBeenCalledExactlyOnceWith(
      uuid(1),
      PHOTO,
      TOKEN,
    );
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    ['nothing', undefined],
    ['an object', { image: PHOTO }],
    ['an empty form', new FormData()],
    ['a text', buildUpload('azul.png')],
  ])('should ask for a photo when it gets %s', async (_, data) => {
    await expect(uploadImage(uuid(1), data)).resolves.toEqual({
      status: 'failed',
      message: 'Escolha uma foto.',
    });
    expect(uploadProductImage).not.toHaveBeenCalled();
  });

  // A tela também verifica, mas qualquer pessoa pode chamar a action
  it('should refuse an invalid photo without calling the API', async () => {
    const file = new File(['x'], 'nota.pdf', { type: 'application/pdf' });

    await expect(uploadImage(uuid(1), buildUpload(file))).resolves.toEqual({
      status: 'failed',
      message: 'nota.pdf não é uma foto JPEG, PNG ou WebP.',
    });
    expect(uploadProductImage).not.toHaveBeenCalled();
  });

  it.each([
    ['LIMIT_FILE_SIZE', 'azul.png tem mais de 5 MB. Escolha uma foto menor.'],
    ['LIMIT_UNEXPECTED_FILE', 'Erro no upload do arquivo'],
  ])('should explain the refusal %s', async (code, message) => {
    vi.mocked(uploadProductImage).mockRejectedValue(
      new ApiError(400, 'Erro no upload do arquivo', {
        details: { code, field: 'images' },
      }),
    );

    await expect(uploadImage(uuid(1), buildUpload())).resolves.toEqual({
      status: 'failed',
      message,
    });
  });

  it('should tell when the product is gone', async () => {
    vi.mocked(uploadProductImage).mockRejectedValue(
      new ApiError(404, 'Produto não encontrado'),
    );

    await expect(uploadImage(uuid(1), buildUpload())).resolves.toEqual({
      status: 'not-found',
    });
  });
});

describe('removeImage', () => {
  it('should delete the photo with the token, leaving the refresh for later', async () => {
    await expect(removeImage(uuid(700))).resolves.toEqual({
      status: 'success',
    });

    expect(deleteImage).toHaveBeenCalledExactlyOnceWith(uuid(700), TOKEN);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('should succeed when someone else already removed the photo', async () => {
    vi.mocked(deleteImage).mockRejectedValue(
      new ApiError(404, 'Imagem não encontrada'),
    );

    await expect(removeImage(uuid(700))).resolves.toEqual({
      status: 'success',
    });
  });
});

describe('refreshProducts', () => {
  it('should refresh the list and the store', async () => {
    await expect(refreshProducts()).resolves.toEqual({ status: 'success' });

    expectRefresh();
  });
});

/** Cada action, a chamada à API que ela faz e o que vai para o log. */
const BY_ID = [
  {
    name: 'openProduct',
    call: (id: unknown) => openProduct(id),
    service: getProduct,
    failure: 'Falha ao abrir o produto',
  },
  {
    name: 'editProduct',
    call: (id: unknown) => editProduct(id, INPUT),
    service: updateProduct,
    failure: 'Falha ao salvar o produto',
  },
  {
    name: 'removeProduct',
    call: (id: unknown) => removeProduct(id),
    service: deleteProduct,
    failure: 'Falha ao excluir o produto',
  },
  {
    name: 'uploadImage',
    call: (id: unknown) => uploadImage(id, buildUpload()),
    service: uploadProductImage,
    failure: 'Falha ao enviar a foto',
  },
  {
    name: 'removeImage',
    call: (id: unknown) => removeImage(id),
    service: deleteImage,
    failure: 'Falha ao remover a foto',
  },
];

// Visitantes e clientes estão em admin-actions-access.test.ts
describe.each(BY_ID)('$name', ({ call, service, failure }) => {
  const reject = (error: Error) =>
    vi.mocked(service as () => Promise<unknown>).mockRejectedValue(error);

  it.each([undefined, null, 1, '', '../users', `${uuid(1)}/x`, [uuid(1)]])(
    'should find nothing, without calling the API, for the id %j',
    async (id) => {
      await expect(call(id)).resolves.toEqual({ status: 'not-found' });
      expect(service).not.toHaveBeenCalled();
    },
  );

  it.each([401, 403])('should go to the login on %i', async (status) => {
    reject(new ApiError(status, 'Acesso negado'));

    await expect(catchRedirect(call(uuid(1)))).resolves.toMatchObject({
      url: '/admin/login',
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([400, 429, 500, 503])(
    'should report the status %i without refreshing the page',
    async (status) => {
      reject(new ApiError(status, 'Mensagem'));

      await expect(call(uuid(1))).resolves.toEqual({
        status: 'failed',
        message: 'Mensagem',
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it('should say in the log which operation failed', async () => {
    reject(new ApiError(500, 'Erro'));

    await call(uuid(1));

    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      `${failure}: 500 Erro`,
    );
  });

  it('should rethrow errors that did not come from the API', async () => {
    reject(new Error('bug'));

    await expect(call(uuid(1))).rejects.toThrow('bug');
  });
});
