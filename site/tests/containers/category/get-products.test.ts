// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { parseFilters } from '@/containers/category/filters';
import { getProducts } from '@/containers/category/get-products';
import { ApiError } from '@/services/api';
import {
  addMainImages,
  listAllProducts,
  listProducts,
} from '@/services/products';
import type { Product } from '@/types/product';

import { buildProduct, buildProducts, uuid } from '../../helpers/factories';

vi.mock('@/services/products');

const CATEGORY_ID = uuid(900);

/** `listProducts` pagina como a API, e `listAllProducts` devolve todos. */
function mockCatalog(products: Product[]) {
  vi.mocked(listProducts).mockImplementation(async ({ skip, limit }) => ({
    data: products.slice(skip, skip + limit),
    total: products.length,
  }));
  vi.mocked(listAllProducts).mockResolvedValue(products);
}

async function getPage(searchParams: Record<string, string>) {
  const { items, ...page } = await getProducts(
    CATEGORY_ID,
    parseFilters(searchParams),
  );

  return { names: items.map(({ product }) => product.name), ...page };
}

beforeEach(() => {
  vi.mocked(addMainImages).mockImplementation(async (products) =>
    products.map((product) => ({ product })),
  );
});

describe('without search or sorting', () => {
  it('should let the API paginate, 12 products at a time', async () => {
    mockCatalog(buildProducts(30));

    const page = await getPage({ pagina: '2' });

    expect(page).toEqual({
      names: buildProducts(24)
        .slice(12)
        .map(({ name }) => name),
      total: 30,
      page: 2,
      pageCount: 3,
    });
    expect(listProducts).toHaveBeenCalledExactlyOnceWith({
      categoryId: CATEGORY_ID,
      skip: 12,
      limit: 12,
    });
    expect(listAllProducts).not.toHaveBeenCalled();
  });

  it.each([
    [0, 1],
    [12, 1],
    [13, 2],
  ])('should split %i products into %i page(s)', async (total, pageCount) => {
    mockCatalog(buildProducts(total));

    await expect(getPage({})).resolves.toMatchObject({ total, pageCount });
  });

  it('should show the last page when the requested one does not exist', async () => {
    mockCatalog(buildProducts(30));

    const page = await getPage({ pagina: '99' });

    expect(page.page).toBe(3);
    expect(page.names).toHaveLength(6);
  });

  it('should show page 1 of an empty category', async () => {
    mockCatalog([]);

    await expect(getPage({ pagina: '5' })).resolves.toEqual({
      names: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });

  it.each([
    ['ate-100', { maxPrice: 9999 }],
    ['100-a-200', { minPrice: 10000, maxPrice: 19999 }],
    ['acima-de-200', { minPrice: 20000 }],
  ])('should send the size and the range %s in cents', async (preco, range) => {
    mockCatalog([]);

    await getPage({ tamanho: 'G', preco });

    expect(listProducts).toHaveBeenCalledWith({
      categoryId: CATEGORY_ID,
      size: 'G',
      ...range,
      skip: 0,
      limit: 12,
    });
  });
});

describe('with search', () => {
  it('should let the API search, filter and paginate', async () => {
    mockCatalog(buildProducts(30));

    const page = await getPage({
      q: ' Calça ',
      tamanho: 'M',
      preco: '100-a-200',
      pagina: '2',
    });

    expect(page).toMatchObject({ total: 30, page: 2, pageCount: 3 });
    expect(page.names[0]).toBe('Peça 13');
    expect(listProducts).toHaveBeenCalledExactlyOnceWith({
      categoryId: CATEGORY_ID,
      name: 'Calça',
      size: 'M',
      minPrice: 10000,
      maxPrice: 19999,
      skip: 12,
      limit: 12,
    });
    expect(listAllProducts).not.toHaveBeenCalled();
  });

  it('should be empty when no name matches', async () => {
    mockCatalog([]);

    await expect(getPage({ q: 'vestido' })).resolves.toEqual({
      names: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });

  it('should keep the search when going back to the last page', async () => {
    mockCatalog(buildProducts(14));

    const page = await getPage({ q: 'peca', pagina: '99' });

    expect(page.page).toBe(2);
    expect(page.names).toHaveLength(2);
    expect(listProducts).toHaveBeenLastCalledWith({
      categoryId: CATEGORY_ID,
      name: 'peca',
      skip: 12,
      limit: 12,
    });
  });
});

describe('with sorting', () => {
  const PRODUCTS = [
    buildProduct({ name: 'Calça jeans', price: 12990 }),
    buildProduct({ name: 'Camiseta', price: 9900 }),
    buildProduct({ name: 'CALÇA de linho', price: 100000 }),
  ];

  it('should fetch only what matches the search and the filters', async () => {
    mockCatalog(PRODUCTS);

    const page = await getPage({
      q: 'calca',
      tamanho: 'M',
      preco: 'acima-de-200',
      ordem: 'maior-preco',
    });

    expect(page.total).toBe(3);
    expect(listAllProducts).toHaveBeenCalledExactlyOnceWith({
      categoryId: CATEGORY_ID,
      name: 'calca',
      size: 'M',
      minPrice: 20000,
    });
    expect(listProducts).not.toHaveBeenCalled();
  });

  it.each([
    ['menor-preco', ['Camiseta', 'Calça jeans', 'CALÇA de linho']],
    ['maior-preco', ['CALÇA de linho', 'Calça jeans', 'Camiseta']],
  ])('should sort by %s', async (ordem, names) => {
    mockCatalog(PRODUCTS);

    await expect(getPage({ ordem })).resolves.toMatchObject({ names });
  });

  it('should sort before splitting into pages', async () => {
    mockCatalog(
      buildProducts(14).map((product, index) => ({
        ...product,
        price: 1000 - index,
      })),
    );

    const page = await getPage({ ordem: 'menor-preco', pagina: '2' });

    expect(page.names).toEqual(['Peça 2', 'Peça 1']);
    expect(page.pageCount).toBe(2);
  });

  it('should show the last page when the requested one does not exist', async () => {
    mockCatalog(buildProducts(14));

    const page = await getPage({ ordem: 'menor-preco', pagina: '99' });

    expect(page.page).toBe(2);
    expect(page.names).toHaveLength(2);
  });

  it('should fetch images only for the products on the page', async () => {
    mockCatalog(buildProducts(40));

    await getPage({ ordem: 'menor-preco' });

    expect(vi.mocked(addMainImages).mock.calls[0][0]).toHaveLength(12);
  });
});

it('should reject when the API fails', async () => {
  vi.mocked(listProducts).mockRejectedValue(new ApiError(503, 'Fora do ar'));

  await expect(getPage({})).rejects.toMatchObject({ status: 503 });
});
