import prismaClient from '@/infrastructure/config/prisma';
import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';

import { IDS, makeCategory } from '../../helpers/fixtures';
import { asPrismaMock } from '../../helpers/prisma.mock';

jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('../../helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

describe('PrismaCategoryRepository', () => {
  const repository = new PrismaCategoryRepository();

  it('listAll should return every category', async () => {
    const categories = [makeCategory()];
    prisma.category.findMany.mockResolvedValue(categories);

    await expect(repository.listAll()).resolves.toBe(categories);
    expect(prisma.category.findMany).toHaveBeenCalledWith();
  });

  it('listOne should find the category by id', async () => {
    const category = makeCategory();
    prisma.category.findUnique.mockResolvedValue(category);

    await expect(repository.listOne(IDS.category)).resolves.toBe(category);
    expect(prisma.category.findUnique).toHaveBeenCalledWith({
      where: { id: IDS.category },
    });
  });

  it('create should insert the category', async () => {
    await repository.create({ name: 'Eletrônicos' });

    expect(prisma.category.create).toHaveBeenCalledWith({
      data: { name: 'Eletrônicos' },
    });
  });

  it('update should update the category by id', async () => {
    await repository.update(IDS.category, { name: 'Informática' });

    expect(prisma.category.update).toHaveBeenCalledWith({
      data: { name: 'Informática' },
      where: { id: IDS.category },
    });
  });

  it('delete should remove the category by id', async () => {
    await repository.delete(IDS.category);

    expect(prisma.category.delete).toHaveBeenCalledWith({
      where: { id: IDS.category },
    });
  });

  it.each([
    [3, true],
    [0, false],
  ])('hasProducts should return %p products as %p', async (count, expected) => {
    prisma.product.count.mockResolvedValue(count);

    await expect(repository.hasProducts(IDS.category)).resolves.toBe(expected);
    expect(prisma.product.count).toHaveBeenCalledWith({
      where: { categoryId: IDS.category },
    });
  });
});
