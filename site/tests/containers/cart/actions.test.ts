// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { getCartProducts } from '@/containers/cart/actions';
import { ApiError } from '@/services/api';
import { getMainImage, getProduct } from '@/services/products';

import { buildImage, buildProduct, uuid } from '../../helpers/factories';

vi.mock('@/services/products');

describe('getCartProducts', () => {
  it('should return only the data that the cart shows', async () => {
    const product = buildProduct();
    vi.mocked(getProduct).mockResolvedValue(product);
    vi.mocked(getMainImage).mockResolvedValue(buildImage());

    await expect(getCartProducts([uuid(1)])).resolves.toEqual([
      {
        id: uuid(1),
        status: 'found',
        product: {
          name: product.name,
          price: product.price,
          stocks: product.stocks,
          image: { storageKey: 'foto.webp' },
        },
      },
    ]);
    expect(getProduct).toHaveBeenCalledWith(uuid(1));
    expect(getMainImage).toHaveBeenCalledWith(uuid(1));
  });

  it('should tell a deleted product from one that failed to load', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(getProduct).mockImplementation(async (id) => {
      if (id === uuid(2)) throw new ApiError(404, 'Produto não encontrado');
      if (id === uuid(3)) throw new ApiError(503, 'Fora do ar');
      return buildProduct({ id });
    });

    const results = await getCartProducts([uuid(1), uuid(2), uuid(3)]);

    expect(results).toEqual([
      expect.objectContaining({ id: uuid(1), status: 'found' }),
      { id: uuid(2), status: 'not-found' },
      { id: uuid(3), status: 'failed' },
    ]);
    // Um produto excluído é esperado e não polui o log
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('should fetch a repeated id once', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildProduct());

    await expect(getCartProducts([uuid(1), uuid(1)])).resolves.toHaveLength(1);
    expect(getProduct).toHaveBeenCalledTimes(1);
  });

  it('should accept 20 ids but not 21', async () => {
    vi.mocked(getProduct).mockResolvedValue(buildProduct());
    const ids = Array.from({ length: 21 }, (_, index) => uuid(index));

    await expect(getCartProducts(ids)).resolves.toEqual([]);
    expect(getProduct).not.toHaveBeenCalled();

    await expect(getCartProducts(ids.slice(1))).resolves.toHaveLength(20);
  });

  it.each([
    { input: undefined },
    { input: 'texto' },
    { input: { length: 1 } },
    { input: [uuid(1), '../users'] },
    { input: [null] },
  ])('should not call the API for $input', async ({ input }) => {
    await expect(getCartProducts(input)).resolves.toEqual([]);
    expect(getProduct).not.toHaveBeenCalled();
    expect(getMainImage).not.toHaveBeenCalled();
  });

  it('should rethrow errors that did not come from the API', async () => {
    vi.mocked(getProduct).mockRejectedValue(new Error('bug'));

    await expect(getCartProducts([uuid(1)])).rejects.toThrow('bug');
  });
});
