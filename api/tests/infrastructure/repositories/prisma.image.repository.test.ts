import prismaClient from '@/infrastructure/config/prisma';
import { PrismaImageRepository } from '@/infrastructure/repositories/prisma.image.repository';

import { IDS, makeImage } from '../../helpers/fixtures';
import { asPrismaMock, mockTransactions } from '../../helpers/prisma.mock';

jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('../../helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

const orderBy = [{ position: 'asc' }, { id: 'asc' }];

// Confere que o produto foi travado com SELECT ... FOR UPDATE
const expectProductLocked = () => {
  expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);

  const [strings, productId] = prisma.$queryRaw.mock.calls[0];

  expect(strings.join('?')).toBe(
    'SELECT id FROM products WHERE id = ? FOR UPDATE',
  );
  expect(productId).toBe(IDS.product);
};

describe('PrismaImageRepository', () => {
  const repository = new PrismaImageRepository();

  beforeEach(() => {
    mockTransactions(prisma);
  });

  it('listByProduct should return the images ordered by position', async () => {
    const images = [makeImage()];
    prisma.image.findMany.mockResolvedValue(images);

    await expect(repository.listByProduct(IDS.product)).resolves.toBe(images);
    expect(prisma.image.findMany).toHaveBeenCalledWith({
      where: { productId: IDS.product },
      orderBy,
    });
  });

  it('listOne should find the image by id', async () => {
    const image = makeImage();
    prisma.image.findUnique.mockResolvedValue(image);

    await expect(repository.listOne(IDS.image)).resolves.toBe(image);
    expect(prisma.image.findUnique).toHaveBeenCalledWith({
      where: { id: IDS.image },
    });
  });

  describe('createMany', () => {
    it('should start at position 0 and mark the first image as primary', async () => {
      prisma.image.findFirst.mockResolvedValue(null);

      await repository.createMany(IDS.product, ['a.jpg', 'b.png']);

      expectProductLocked();
      expect(prisma.image.findFirst).toHaveBeenCalledWith({
        where: { productId: IDS.product },
        orderBy: { position: 'desc' },
      });
      expect(prisma.image.createMany).toHaveBeenCalledWith({
        data: [
          {
            storageKey: 'a.jpg',
            productId: IDS.product,
            position: 0,
            isPrimary: true,
          },
          {
            storageKey: 'b.png',
            productId: IDS.product,
            position: 1,
            isPrimary: false,
          },
        ],
      });
    });

    it('should append after the last image without changing the primary', async () => {
      prisma.image.findFirst.mockResolvedValue(makeImage({ position: 4 }));

      await repository.createMany(IDS.product, ['c.webp', 'd.jpg']);

      expect(prisma.image.createMany).toHaveBeenCalledWith({
        data: [
          {
            storageKey: 'c.webp',
            productId: IDS.product,
            position: 5,
            isPrimary: false,
          },
          {
            storageKey: 'd.jpg',
            productId: IDS.product,
            position: 6,
            isPrimary: false,
          },
        ],
      });
    });
  });

  describe('update', () => {
    const images = [
      makeImage({ id: 'a', position: 0, isPrimary: true }),
      makeImage({ id: 'b', position: 1, isPrimary: false }),
      makeImage({ id: 'c', position: 2, isPrimary: false }),
    ];

    beforeEach(() => {
      prisma.image.findUniqueOrThrow.mockResolvedValue(
        makeImage({ productId: IDS.product }),
      );
      prisma.image.findMany.mockResolvedValue(images);
    });

    it('should move the image and make it the only primary', async () => {
      await repository.update('c', { position: 0, isPrimary: true });

      expect(prisma.image.findUniqueOrThrow).toHaveBeenCalledWith({
        where: { id: 'c' },
      });
      expectProductLocked();
      expect(prisma.image.findMany).toHaveBeenCalledWith({
        where: { productId: IDS.product },
        orderBy,
      });
      expect(prisma.image.update.mock.calls).toEqual([
        [{ data: { position: 1, isPrimary: false }, where: { id: 'a' } }],
        [{ data: { position: 2, isPrimary: false }, where: { id: 'b' } }],
        [{ data: { position: 0, isPrimary: true }, where: { id: 'c' } }],
      ]);
    });

    it('should only reorder when the image is not set as primary', async () => {
      await repository.update('a', { position: 2, isPrimary: false });

      expect(prisma.image.update.mock.calls).toEqual([
        [{ data: { position: 2, isPrimary: true }, where: { id: 'a' } }],
        [{ data: { position: 0, isPrimary: false }, where: { id: 'b' } }],
        [{ data: { position: 1, isPrimary: false }, where: { id: 'c' } }],
      ]);
    });

    it('should skip the write when nothing changes', async () => {
      await repository.update('b', { position: 1, isPrimary: false });

      expect(prisma.image.update).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    beforeEach(() => {
      prisma.image.findUniqueOrThrow.mockResolvedValue(
        makeImage({ productId: IDS.product }),
      );
    });

    it('should delete a secondary image without touching the others', async () => {
      prisma.image.delete.mockResolvedValue(makeImage({ isPrimary: false }));

      await repository.delete(IDS.image);

      expectProductLocked();
      expect(prisma.image.delete).toHaveBeenCalledWith({
        where: { id: IDS.image },
      });
      expect(prisma.image.findFirst).not.toHaveBeenCalled();
      expect(prisma.image.update).not.toHaveBeenCalled();
    });

    it('should promote the next image when the primary is deleted', async () => {
      prisma.image.delete.mockResolvedValue(makeImage({ isPrimary: true }));
      prisma.image.findFirst.mockResolvedValue(makeImage({ id: 'next' }));

      await repository.delete(IDS.image);

      expect(prisma.image.findFirst).toHaveBeenCalledWith({
        where: { productId: IDS.product },
        orderBy,
      });
      expect(prisma.image.update).toHaveBeenCalledWith({
        data: { isPrimary: true },
        where: { id: 'next' },
      });
    });

    it('should do nothing else when the deleted primary was the last image', async () => {
      prisma.image.delete.mockResolvedValue(makeImage({ isPrimary: true }));
      prisma.image.findFirst.mockResolvedValue(null);

      await repository.delete(IDS.image);

      expect(prisma.image.update).not.toHaveBeenCalled();
    });
  });
});
