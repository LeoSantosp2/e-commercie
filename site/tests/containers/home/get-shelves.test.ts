// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getShelves } from '@/containers/home/get-shelves';
import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import { addMainImages, listProducts } from '@/services/products';

import {
  buildCategory,
  buildImage,
  buildProduct,
  uuid,
} from '../../helpers/factories';

vi.mock('@/services/categories');
vi.mock('@/services/products');

const SHIRTS = buildCategory({ id: uuid(901), name: 'Camisetas' });
const PANTS = buildCategory({ id: uuid(902), name: 'Calças' });

/** O nome buscado em cada prateleira. Sem ele, a prateleira aparece toda. */
const getSearchedNames = () =>
  vi.mocked(listProducts).mock.calls.map(([{ name }]) => name);

beforeEach(() => {
  vi.mocked(listCategories).mockResolvedValue([SHIRTS, PANTS]);
  vi.mocked(listProducts).mockImplementation(async ({ categoryId }) => ({
    data: [buildProduct({ categoryId, name: `Peça de ${categoryId}` })],
    total: 1,
  }));
  vi.mocked(addMainImages).mockImplementation(async (products) =>
    products.map((product) => ({ product, image: buildImage() })),
  );
});

describe('getShelves', () => {
  it('should build a shelf per category with its newest 12 products', async () => {
    const shelves = await getShelves('');

    expect(shelves).toEqual(
      [SHIRTS, PANTS].map((category) => ({
        category,
        items: [
          {
            product: buildProduct({
              categoryId: category.id,
              name: `Peça de ${category.id}`,
            }),
            image: buildImage(),
          },
        ],
      })),
    );
    expect(vi.mocked(listProducts).mock.calls).toEqual(
      [SHIRTS, PANTS].map(({ id }) => [
        { skip: 0, limit: 12, categoryId: id, name: undefined },
      ]),
    );
  });

  it.each(['calca', 'CALÇAS', 'Calça'])(
    'should show the whole shelf when %j matches its category',
    async (query) => {
      await getShelves(query);

      expect(getSearchedNames()).toEqual([query, undefined]);
    },
  );

  // Um texto que fica vazio sem os acentos está contido em qualquer categoria
  it.each(['^', '´', '\u0301'])(
    'should search %j by name instead of showing every shelf',
    async (query) => {
      await getShelves(query);

      expect(getSearchedNames()).toEqual([query, query]);
    },
  );

  it('should reject when the API fails', async () => {
    vi.mocked(listProducts).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(getShelves('')).rejects.toMatchObject({ status: 503 });
  });
});
