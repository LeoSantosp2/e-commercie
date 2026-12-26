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
  });

  it('listOne should find the product by id', async () => {
    const product = makeProduct();
    prisma.product.findUnique.mockResolvedValue(product);

    await expect(repository.listOne(IDS.product)).resolves.toBe(product);
    expect(prisma.product.findUnique).toHaveBeenCalledWith({
      where: { id: IDS.product },
    });
  });

  it('create should insert the product', async () => {
    await repository.create(body);

    expect(prisma.product.create).toHaveBeenCalledWith({ data: body });
  });

  it('update should update the product by id', async () => {
    await repository.update(IDS.product, body);

    expect(prisma.product.update).toHaveBeenCalledWith({
      data: body,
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
