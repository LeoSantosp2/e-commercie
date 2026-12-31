// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import {
  addMainImages,
  countProducts,
  createProduct,
  deleteImage,
  deleteProduct,
  getMainImage,
  getProduct,
  listAllProducts,
  listProductImages,
  listProducts,
  updateProduct,
  uploadProductImage,
} from '@/services/products';

import { errorResponse, jsonResponse, mockApi } from '../helpers/api';
import {
  buildImage,
  buildProduct,
  buildProducts,
  uuid,
} from '../helpers/factories';

describe('listProducts', () => {
  it('should send the pagination and only the filters in use', async () => {
    const list = { data: [buildProduct()], total: 1 };
    const { fetchMock } = mockApi(() => jsonResponse(list));

    await expect(
      listProducts({
        skip: 0,
        limit: 12,
        categoryId: uuid(900),
        size: 'GG',
        minPrice: 10000,
        maxPrice: undefined,
      }),
    ).resolves.toEqual(list);

    const url = fetchMock.mock.calls[0][0];
    expect(url.pathname).toBe('/api/products');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      skip: '0',
      limit: '12',
      categoryId: uuid(900),
      size: 'GG',
      minPrice: '10000',
    });
  });

  it.each(['Calça', '^', '´', '10% off & cia'])(
    'should send the name %j as it was typed',
    async (name) => {
      const { fetchMock } = mockApi(() => jsonResponse({ data: [], total: 0 }));

      await listProducts({ skip: 0, limit: 12, name });

      expect(fetchMock.mock.calls[0][0].searchParams.get('name')).toBe(name);
    },
  );

  it.each(['', '   ', '\u0301', ' \u0301\u0302 ', '\0', 'azul\0'])(
    'should find nothing, without calling the API, for the name %j',
    async (name) => {
      const { fetchMock } = mockApi(() => errorResponse(400, 'name inválido'));

      await expect(listProducts({ skip: 0, limit: 12, name })).resolves.toEqual(
        { data: [], total: 0 },
      );
      await expect(listAllProducts({ name })).resolves.toEqual([]);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});

describe('countProducts', () => {
  it('should read the total, loading a single product', async () => {
    const { fetchMock } = mockApi(() =>
      jsonResponse({ data: [buildProduct()], total: 42 }),
    );

    await expect(countProducts(uuid(900))).resolves.toBe(42);

    expect(Object.fromEntries(fetchMock.mock.calls[0][0].searchParams)).toEqual(
      { categoryId: uuid(900), skip: '0', limit: '1' },
    );
  });

  it('should reject when the API fails', async () => {
    mockApi(() => errorResponse(500, 'Erro interno do servidor'));

    await expect(countProducts(uuid(900))).rejects.toMatchObject({
      status: 500,
    });
  });
});

describe('listAllProducts', () => {
  /** Pagina como a API, com `total` produtos cadastrados. */
  function mockCatalog(total: number) {
    const products = buildProducts(total);

    return mockApi(({ searchParams }) => {
      const skip = Number(searchParams.get('skip'));
      const limit = Number(searchParams.get('limit'));

      return jsonResponse({ data: products.slice(skip, skip + limit), total });
    });
  }

  it('should fetch every batch and keep the API order', async () => {
    const { fetchMock } = mockCatalog(201);

    const products = await listAllProducts({ categoryId: uuid(900) });

    expect(products.map(({ id }) => id)).toEqual(
      buildProducts(201).map(({ id }) => id),
    );
    const queries = fetchMock.mock.calls.map(([{ searchParams }]) =>
      Object.fromEntries(searchParams),
    );
    expect(queries).toEqual(
      ['0', '100', '200'].map((skip) => ({
        categoryId: uuid(900),
        skip,
        limit: '100',
      })),
    );
  });

  it.each([0, 1, 100])(
    'should make a single call for %i products',
    async (total) => {
      const { fetchMock } = mockCatalog(total);

      await expect(listAllProducts({})).resolves.toHaveLength(total);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('should reject when one of the batches fails', async () => {
    mockApi(({ searchParams }) =>
      searchParams.get('skip') === '0'
        ? jsonResponse({ data: buildProducts(100), total: 150 })
        : errorResponse(500, 'Erro interno do servidor'),
    );

    await expect(listAllProducts({})).rejects.toMatchObject({ status: 500 });
  });
});

describe('getProduct', () => {
  it('should fetch the product by id', async () => {
    const product = buildProduct();
    const { getPaths } = mockApi(() => jsonResponse(product));

    await expect(getProduct(product.id)).resolves.toEqual(product);
    expect(getPaths()).toEqual([`/api/products/${product.id}`]);
  });

  it('should escape the id, so that it cannot reach another route', async () => {
    const { getPaths } = mockApi(() =>
      errorResponse(404, 'Produto não encontrado'),
    );

    await expect(getProduct('a/b')).rejects.toMatchObject({ status: 404 });
    expect(getPaths()).toEqual(['/api/products/a%2Fb']);
  });
});

describe('listProductImages', () => {
  it('should fetch the images of the product, escaping the id', async () => {
    const images = [buildImage()];
    const { getPaths } = mockApi(() => jsonResponse(images));

    await expect(listProductImages('a/b')).resolves.toEqual(images);
    expect(getPaths()).toEqual(['/api/products/a%2Fb/images']);
  });
});

const PRODUCT = {
  name: 'Camiseta básica',
  description: 'Camiseta de algodão com gola redonda',
  price: 5990,
  categoryId: uuid(900),
  stocks: [{ size: 'P' as const, quantity: 10 }],
};

const noContent = () => new Response(null, { status: 204 });

describe('createProduct', () => {
  it('should send the product with the token and return its id', async () => {
    const { fetchMock, getPaths } = mockApi(() =>
      jsonResponse(
        {
          status: 'success',
          message: 'Produto criado com sucesso',
          id: uuid(1),
        },
        201,
      ),
    );

    await expect(createProduct(PRODUCT, 'access-1')).resolves.toBe(uuid(1));

    expect(getPaths()).toEqual(['/api/products']);
    const init = fetchMock.mock.calls[0][1];
    const headers = new Headers(init.headers);
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual(PRODUCT);
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('Authorization')).toBe('Bearer access-1');
  });

  it('should reject with the message of the API', async () => {
    mockApi(() => errorResponse(404, 'Categoria não encontrada'));

    await expect(createProduct(PRODUCT, 'access-1')).rejects.toMatchObject({
      status: 404,
      message: 'Categoria não encontrada',
    });
  });
});

describe('updateProduct', () => {
  it('should send the product to its address, with the token', async () => {
    const { fetchMock, getPaths } = mockApi(noContent);

    await updateProduct(uuid(1), PRODUCT, 'access-1');

    expect(getPaths()).toEqual([`/api/products/${uuid(1)}`]);
    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('PUT');
    expect(JSON.parse(String(init.body))).toEqual(PRODUCT);
    expect(new Headers(init.headers).get('Authorization')).toBe(
      'Bearer access-1',
    );
  });
});

describe.each([
  ['deleteProduct', deleteProduct, '/api/products/'],
  ['deleteImage', deleteImage, '/api/images/'],
])('%s', (_, remove, path) => {
  it('should delete by id, with the token', async () => {
    const { fetchMock, getPaths } = mockApi(noContent);

    await remove(uuid(7), 'access-1');

    expect(getPaths()).toEqual([path + uuid(7)]);
    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('DELETE');
    expect(new Headers(init.headers).get('Authorization')).toBe(
      'Bearer access-1',
    );
  });
});

describe('uploadProductImage', () => {
  it('should send only the file, in the field the API reads', async () => {
    const { fetchMock, getPaths } = mockApi(() =>
      jsonResponse(
        { status: 'success', message: 'Imagens enviadas com sucesso' },
        201,
      ),
    );
    const file = new File(['foto'], 'azul.png', { type: 'image/png' });

    await uploadProductImage(uuid(1), file, 'access-1');

    expect(getPaths()).toEqual([`/api/products/${uuid(1)}/images`]);
    const init = fetchMock.mock.calls[0][1];
    const headers = new Headers(init.headers);
    expect(init.method).toBe('POST');
    expect([...(init.body as FormData)]).toEqual([['images', file]]);
    expect(headers.get('Authorization')).toBe('Bearer access-1');
    // O fetch o define, com o separador dos campos
    expect(headers.has('Content-Type')).toBe(false);
  });
});

describe.each<[string, (id: string) => Promise<unknown>, string]>([
  ['updateProduct', (id) => updateProduct(id, PRODUCT), '/api/products/a%2Fb'],
  ['deleteProduct', (id) => deleteProduct(id), '/api/products/a%2Fb'],
  [
    'uploadProductImage',
    (id) => uploadProductImage(id, new File(['x'], 'azul.png')),
    '/api/products/a%2Fb/images',
  ],
  ['deleteImage', (id) => deleteImage(id), '/api/images/a%2Fb'],
])('%s', (_, call, path) => {
  it('should escape the id and reject with the error of the API', async () => {
    const details = { code: 'LIMIT_FILE_SIZE', field: 'images' };
    const { getPaths } = mockApi(() => errorResponse(400, 'Motivo', details));

    await expect(call('a/b')).rejects.toMatchObject({
      status: 400,
      message: 'Motivo',
      details,
    });
    expect(getPaths()).toEqual([path]);
  });
});

describe('getMainImage', () => {
  const first = buildImage({ id: uuid(701), isPrimary: false });
  const primary = buildImage({ id: uuid(702), position: 1 });

  it('should prefer the primary image over the first one', async () => {
    mockApi(() => jsonResponse([first, primary]));

    await expect(getMainImage(uuid(1))).resolves.toEqual(primary);
  });

  it('should use the first image when none is primary', async () => {
    mockApi(() => jsonResponse([first, { ...primary, isPrimary: false }]));

    await expect(getMainImage(uuid(1))).resolves.toEqual(first);
  });

  it('should be undefined when the product has no image', async () => {
    mockApi(() => jsonResponse([]));

    await expect(getMainImage(uuid(1))).resolves.toBeUndefined();
  });

  it('should be undefined when the API fails', async () => {
    mockApi(() => errorResponse(500, 'Erro interno do servidor'));

    await expect(getMainImage(uuid(1))).resolves.toBeUndefined();
  });

  it('should not hide errors that did not come from the API', async () => {
    mockApi(() => jsonResponse([]));
    vi.stubEnv('API_URL', '');

    await expect(getMainImage(uuid(1))).rejects.toThrow('API_URL is not set');
  });
});

describe('addMainImages', () => {
  it('should keep the order and tolerate a missing image', async () => {
    const products = buildProducts(3);
    mockApi(({ pathname }) => {
      const productId = pathname.split('/')[3];

      return productId === uuid(2)
        ? errorResponse(500, 'Erro interno do servidor')
        : jsonResponse([
            buildImage({ productId, storageKey: `${productId}.webp` }),
          ]);
    });

    const items = await addMainImages(products);

    expect(items.map(({ product }) => product)).toEqual(products);
    expect(items.map(({ image }) => image?.storageKey)).toEqual([
      `${uuid(1)}.webp`,
      undefined,
      `${uuid(3)}.webp`,
    ]);
  });
});
