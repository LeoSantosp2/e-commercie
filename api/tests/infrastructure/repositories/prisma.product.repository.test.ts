import { ProductFilters } from '@/domain/entities/product.entity';
import prismaClient from '@/infrastructure/config/prisma';
import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';

import { IDS, makeProduct } from '../../helpers/fixtures';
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

const include = {
  stocks: {
    select: { size: true, quantity: true },
    orderBy: { size: 'asc' },
  },
};

describe('PrismaProductRepository', () => {
  const repository = new PrismaProductRepository();

  beforeEach(() => {
    mockTransactions(prisma);
  });

  describe('listAll', () => {
    it('should return the page and the total filtered by category', async () => {
      const products = [makeProduct()];
      prisma.product.findMany.mockResolvedValue(products);
      prisma.product.count.mockResolvedValue(1);

      await expect(
        repository.listAll(10, 5, { categoryId: IDS.category }),
      ).resolves.toEqual([products, 1]);
      expect(prisma.product.findMany).toHaveBeenCalledWith({
        skip: 10,
        take: 5,
        where: { categoryId: IDS.category },
        include,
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
        'every filter combined',
        {
          categoryId: IDS.category,
          size: 'GG',
          minPrice: 10000,
          maxPrice: 20000,
        },
        {
          categoryId: IDS.category,
          stocks: { some: { size: 'GG', quantity: { gt: 0 } } },
          price: { gte: 10000, lte: 20000 },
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
              orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
            },
          ],
        ]);
        expect(prisma.product.count.mock.calls).toStrictEqual([[{ where }]]);
      },
    );
  });

  it('listOne should find the product by id', async () => {
    const product = makeProduct();
    prisma.product.findUnique.mockResolvedValue(product);

    await expect(repository.listOne(IDS.product)).resolves.toBe(product);
    expect(prisma.product.findUnique).toHaveBeenCalledWith({
      where: { id: IDS.product },
      include,
    });
  });

  it('create should insert the product with its stocks', async () => {
    await repository.create(body);

    expect(prisma.product.create).toHaveBeenCalledWith({
      data: { ...productData, stocks: { create: stocks } },
    });
  });

  it('create should insert the product without stocks when the list is empty', async () => {
    await repository.create({ ...body, stocks: [] });

    expect(prisma.product.create).toHaveBeenCalledWith({
      data: { ...productData, stocks: { create: [] } },
    });
  });

  it('update should update the product and replace its stocks', async () => {
    await repository.update(IDS.product, body);

    expect(prisma.product.update).toHaveBeenCalledWith({
      data: {
        ...productData,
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
        ...productData,
        stocks: { deleteMany: { size: { notIn: [] } }, upsert: [] },
      },
      where: { id: IDS.product },
    });
  });

  it('delete should remove the product by id', async () => {
    await repository.delete(IDS.product);

    expect(prisma.product.delete).toHaveBeenCalledWith({
      where: { id: IDS.product },
    });
  });
});
