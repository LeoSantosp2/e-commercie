import { ProductFilters } from '@/domain/entities/product.entity';
import prismaClient from '@/infrastructure/config/prisma';
import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';

import { IDS } from '../../helpers/fixtures';
import { asPrismaMock, mockTransactions } from '../../helpers/prisma.mock';

jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('../../helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

const body = {
  name: 'Notebook',
  description: 'Notebook com 16GB de RAM',
  price: 499990,
  categoryId: IDS.category,
  stocks: [
    { size: 'P' as const, quantity: 10 },
    { size: 'GG' as const, quantity: 0 },
  ],
};

const { stocks, ...productData } = body;
const storedProduct = { ...productData, searchName: 'Notebook' };

const include = {
  stocks: {
    select: { size: true, quantity: true },
    orderBy: { size: 'asc' },
  },
};

const omit = { searchName: true };

// Produto como o Prisma devolve: sem a média e a quantidade de avaliações
const makeRow = (id: string = IDS.product) => ({
  id,
  name: 'Notebook',
  description: 'Notebook com 16GB de RAM',
  price: 499990,
  categoryId: IDS.category,
  stocks: [{ size: 'M', quantity: 10 }],
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
});

const ratingsQuery = (...ids: string[]) => ({
  by: ['productId'],
  where: { productId: { in: ids } },
  _avg: { rating: true },
  _count: true,
});

describe('PrismaProductRepository', () => {
  const repository = new PrismaProductRepository();

  beforeEach(() => {
    mockTransactions(prisma);
    prisma.product.findMany.mockResolvedValue([]);
    prisma.review.groupBy.mockResolvedValue([]);
  });

  describe('listAll', () => {
    it('should return the page and the total filtered by category', async () => {
      const row = makeRow();
      prisma.product.findMany.mockResolvedValue([row]);
      prisma.product.count.mockResolvedValue(1);

      await expect(
        repository.listAll(10, 5, { categoryId: IDS.category }),
      ).resolves.toEqual([
        [{ ...row, averageRating: null, reviewCount: 0 }],
        1,
      ]);
      expect(prisma.product.findMany).toHaveBeenCalledWith({
        skip: 10,
        take: 5,
        where: { categoryId: IDS.category },
        include,
        omit,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      });
      expect(prisma.product.count).toHaveBeenCalledWith({
        where: { categoryId: IDS.category },
      });
    });

    it('should not filter when there is no category', async () => {
      prisma.product.findMany.mockResolvedValue([]);
      prisma.product.count.mockResolvedValue(0);

      await expect(
        repository.listAll(0, 10, { categoryId: '' }),
      ).resolves.toEqual([[], 0]);
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      );
      expect(prisma.product.count).toHaveBeenCalledWith({ where: {} });
    });

    it.each<[string, ProductFilters, object]>([
      ['nothing when there are no filters', { categoryId: '' }, {}],
      [
        'nothing when the filters are undefined',
        {
          categoryId: '',
          size: undefined,
          minPrice: undefined,
          maxPrice: undefined,
          name: undefined,
        },
        {},
      ],
      [
        'size only with available stock',
        { categoryId: '', size: 'M' },
        { stocks: { some: { size: 'M', quantity: { gt: 0 } } } },
      ],
      [
        'minPrice as an inclusive lower limit',
        { categoryId: '', minPrice: 20000 },
        { price: { gte: 20000 } },
      ],
      [
        'maxPrice as an inclusive upper limit',
        { categoryId: '', maxPrice: 10000 },
        { price: { lte: 10000 } },
      ],
      [
        'both prices',
        { categoryId: '', minPrice: 10000, maxPrice: 20000 },
        { price: { gte: 10000, lte: 20000 } },
      ],
      [
        'prices equal to 0',
        { categoryId: '', minPrice: 0, maxPrice: 0 },
        { price: { gte: 0, lte: 0 } },
      ],
      [
        'part of the name in any case',
        { categoryId: '', name: 'Camisa' },
        { searchName: { contains: 'Camisa', mode: 'insensitive' } },
      ],
      [
        'every filter combined',
        {
          categoryId: IDS.category,
          size: 'GG',
          minPrice: 10000,
          maxPrice: 20000,
          name: 'camisa',
        },
        {
          categoryId: IDS.category,
          stocks: { some: { size: 'GG', quantity: { gt: 0 } } },
          price: { gte: 10000, lte: 20000 },
          searchName: { contains: 'camisa', mode: 'insensitive' },
        },
      ],
    ])(
      'should filter the page and the total by %s',
      async (_, filters, where) => {
        await repository.listAll(0, 10, filters);

        expect(prisma.product.findMany.mock.calls).toStrictEqual([
          [
            {
              skip: 0,
              take: 10,
              where,
              include,
              omit,
              orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
            },
          ],
        ]);
        expect(prisma.product.count.mock.calls).toStrictEqual([[{ where }]]);
      },
    );
  });

  describe('ratings', () => {
    it('listAll should add the ratings of the whole page with a single query', async () => {
      const [first, second, third] = ['first', 'second', 'third'].map((id) =>
        makeRow(id),
      );
      prisma.product.findMany.mockResolvedValue([first, second, third]);
      prisma.product.count.mockResolvedValue(30);
      // Fora da ordem da página e sem o produto que não tem avaliações
      prisma.review.groupBy.mockResolvedValue([
        { productId: 'third', _avg: { rating: 2 }, _count: 1 },
        { productId: 'first', _avg: { rating: 13 / 3 }, _count: 3 },
      ]);

      await expect(
        repository.listAll(0, 3, { categoryId: '' }),
      ).resolves.toStrictEqual([
        [
          { ...first, averageRating: 4.3, reviewCount: 3 },
          { ...second, averageRating: null, reviewCount: 0 },
          { ...third, averageRating: 2, reviewCount: 1 },
        ],
        30,
      ]);
      expect(prisma.review.groupBy.mock.calls).toStrictEqual([
        [ratingsQuery('first', 'second', 'third')],
      ]);
    });

    it.each([
      [13 / 3, 4.3],
      [14 / 3, 4.7],
      [4.25, 4.3],
      [4.96, 5],
      [1, 1],
    ])(
      'listOne should round the average %p to %p',
      async (average, rounded) => {
        prisma.product.findUnique.mockResolvedValue(makeRow());
        prisma.review.groupBy.mockResolvedValue([
          { productId: IDS.product, _avg: { rating: average }, _count: 3 },
        ]);

        await expect(repository.listOne(IDS.product)).resolves.toStrictEqual({
          ...makeRow(),
          averageRating: rounded,
          reviewCount: 3,
        });
        expect(prisma.review.groupBy.mock.calls).toStrictEqual([
          [ratingsQuery(IDS.product)],
        ]);
      },
    );
  });

  // String.raw mantém as barras invertidas como estão escritas
  it.each([
    ['%', String.raw`\%`],
    ['_', String.raw`\_`],
    ['\\', '\\\\'],
    ['%%', String.raw`\%\%`],
    [String.raw`50%_a\b`, String.raw`50\%\_a\\b`],
  ])('listAll should escape the name %s as %s', async (name, contains) => {
    await repository.listAll(0, 10, { categoryId: '', name });

    const where = { searchName: { contains, mode: 'insensitive' } };
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );
    expect(prisma.product.count).toHaveBeenCalledWith({ where });
  });

  // Os acentos usam escapes para distinguir as formas composta e decomposta
  it.each([
    ['without accents', 'calca', 'calca'],
    ['with composed accents', 'cal\u00e7a', 'calca'],
    ['with decomposed accents', 'calc\u0327a', 'calca'],
    ['with uppercase accents', 'T\u00caNIS', 'TENIS'],
    ['with accents and wildcards', 'cal\u00e7a_50%', String.raw`calca\_50\%`],
    ['with an accent on a wildcard', '50%\u0301', String.raw`50\%`],
  ])(
    'listAll should search only the unaccented name for a term %s',
    async (_, name, contains) => {
      await repository.listAll(0, 10, { categoryId: '', name });

      const where = { searchName: { contains, mode: 'insensitive' } };
      expect(prisma.product.findMany.mock.calls).toStrictEqual([
        [expect.objectContaining({ where })],
      ]);
      expect(prisma.product.count.mock.calls).toStrictEqual([[{ where }]]);
    },
  );

  it('listOne should find the product by id', async () => {
    const row = makeRow();
    prisma.product.findUnique.mockResolvedValue(row);

    await expect(repository.listOne(IDS.product)).resolves.toEqual({
      ...row,
      averageRating: null,
      reviewCount: 0,
    });
    expect(prisma.product.findUnique).toHaveBeenCalledWith({
      where: { id: IDS.product },
      include,
      omit,
    });
  });

  it('listOne should return null when the product does not exist', async () => {
    prisma.product.findUnique.mockResolvedValue(null);

    await expect(repository.listOne(IDS.product)).resolves.toBeNull();
    expect(prisma.review.groupBy).not.toHaveBeenCalled();
  });

  it('create should insert the product with its stocks and return its id', async () => {
    prisma.product.create.mockResolvedValue({ id: IDS.product });

    await expect(repository.create(body)).resolves.toBe(IDS.product);
    expect(prisma.product.create).toHaveBeenCalledWith({
      data: { ...storedProduct, stocks: { create: stocks } },
      select: { id: true },
    });
  });

  it('create should insert the product without stocks when the list is empty', async () => {
    prisma.product.create.mockResolvedValue({ id: IDS.product });

    await expect(repository.create({ ...body, stocks: [] })).resolves.toBe(
      IDS.product,
    );
    expect(prisma.product.create).toHaveBeenCalledWith({
      data: { ...storedProduct, stocks: { create: [] } },
      select: { id: true },
    });
  });

  it('update should update the product and replace its stocks', async () => {
    await repository.update(IDS.product, body);

    expect(prisma.product.update).toHaveBeenCalledWith({
      data: {
        ...storedProduct,
        stocks: {
          deleteMany: { size: { notIn: ['P', 'GG'] } },
          upsert: [
            {
              where: { productId_size: { productId: IDS.product, size: 'P' } },
              create: { size: 'P', quantity: 10 },
              update: { quantity: 10 },
            },
            {
              where: { productId_size: { productId: IDS.product, size: 'GG' } },
              create: { size: 'GG', quantity: 0 },
              update: { quantity: 0 },
            },
          ],
        },
      },
      where: { id: IDS.product },
    });
  });

  it('update should remove every stock when the list is empty', async () => {
    await repository.update(IDS.product, { ...body, stocks: [] });

    expect(prisma.product.update).toHaveBeenCalledWith({
      data: {
        ...storedProduct,
        stocks: { deleteMany: { size: { notIn: [] } }, upsert: [] },
      },
      where: { id: IDS.product },
    });
  });

  describe.each([
    ['composed', 'Cal\u00e7a T\u00c9RMICA 50%'],
    ['decomposed', 'Calc\u0327a TE\u0301RMICA 50%'],
  ])('with a name in the %s form', (_, name) => {
    // O curinga só é escapado na busca, nunca no valor gravado
    const expected = expect.objectContaining({
      name,
      searchName: 'Calca TERMICA 50%',
    });

    it('create should store the original and the unaccented names', async () => {
      prisma.product.create.mockResolvedValue({ id: IDS.product });

      await repository.create({ ...body, name });

      expect(prisma.product.create).toHaveBeenCalledWith({
        data: expected,
        select: { id: true },
      });
    });

    it('update should store the original and the unaccented names', async () => {
      await repository.update(IDS.product, { ...body, name });

      expect(prisma.product.update).toHaveBeenCalledWith({
        data: expected,
        where: { id: IDS.product },
      });
    });
  });

  it('delete should remove the product by id', async () => {
    await repository.delete(IDS.product);

    expect(prisma.product.delete).toHaveBeenCalledWith({
      where: { id: IDS.product },
    });
  });
});
