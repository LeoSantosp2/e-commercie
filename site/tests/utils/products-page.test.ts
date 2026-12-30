// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { addMainImages, listProducts } from '@/services/products';
import { getPageCount, getProductsPage } from '@/utils/products-page';

import { buildImage, buildProducts } from '../helpers/factories';

vi.mock('@/services/products');

const IMAGE = buildImage();

/** `listProducts` pagina como a API. */
function mockCatalog(count: number) {
  vi.mocked(listProducts).mockImplementation(async ({ skip, limit }) => ({
    data: buildProducts(count).slice(skip, skip + limit),
    total: count,
  }));
}

beforeEach(() => {
  vi.mocked(addMainImages).mockImplementation(async (products) =>
    products.map((product) => ({ product, image: IMAGE })),
  );
});

describe('getPageCount', () => {
  it.each([
    [0, 1],
    [1, 1],
    [8, 1],
    [9, 2],
    [16, 2],
    [17, 3],
  ])('should split %i products, 8 at a time, into %i', (total, pageCount) => {
    expect(getPageCount(total, 8)).toBe(pageCount);
  });
});

describe('getProductsPage', () => {
  it('should ask for the page with the filters, and add the images', async () => {
    mockCatalog(20);

    const page = await getProductsPage({ name: 'peca', size: 'M' }, 2, 8);

    expect(page).toEqual({
      items: buildProducts(16)
        .slice(8)
        .map((product) => ({ product, image: IMAGE })),
      total: 20,
      page: 2,
      pageCount: 3,
    });
    expect(listProducts).toHaveBeenCalledExactlyOnceWith({
      name: 'peca',
      size: 'M',
      skip: 8,
      limit: 8,
    });
  });

  it('should show the last page, still filtered, beyond the end', async () => {
    mockCatalog(20);

    const page = await getProductsPage({ name: 'peca' }, 1_000_000, 8);

    expect(page).toMatchObject({ total: 20, page: 3, pageCount: 3 });
    expect(page.items.map(({ product }) => product.name)).toEqual([
      'Peça 17',
      'Peça 18',
      'Peça 19',
      'Peça 20',
    ]);
    expect(listProducts).toHaveBeenLastCalledWith({
      name: 'peca',
      skip: 16,
      limit: 8,
    });
    expect(addMainImages).toHaveBeenCalledTimes(1);
  });

  it.each([1, 5])('should be page 1 of 1 when empty, from %i', async (page) => {
    mockCatalog(0);

    await expect(getProductsPage({}, page, 8)).resolves.toEqual({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });

  it('should reject when the API fails', async () => {
    vi.mocked(listProducts).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(getProductsPage({}, 1, 8)).rejects.toMatchObject({
      status: 503,
    });
  });
});
