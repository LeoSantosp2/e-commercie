import prismaClient from '@/infrastructure/config/prisma';
import { PrismaReviewRepository } from '@/infrastructure/repositories/prisma.review.repository';

import { IDS, makeReview } from '../../helpers/fixtures';
import { asPrismaMock, mockTransactions } from '../../helpers/prisma.mock';

jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('../../helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

// Do autor, somente o nome: o e-mail não pode ser exposto
const select = {
  id: true,
  rating: true,
  comment: true,
  productId: true,
  customerId: true,
  createdAt: true,
  updatedAt: true,
  customer: { select: { user: { select: { name: true } } } },
};

// Avaliação como o Prisma devolve, com o nome do autor aninhado
const makeRow = () => {
  const { customerName, ...review } = makeReview();

  return { ...review, customer: { user: { name: customerName } } };
};

describe('PrismaReviewRepository', () => {
  const repository = new PrismaReviewRepository();

  beforeEach(() => {
    mockTransactions(prisma);
  });

  // O toStrictEqual garante que o objeto aninhado "customer" não é devolvido
  it('listByProduct should return the flattened page, newest first, and the total', async () => {
    prisma.review.findMany.mockResolvedValue([makeRow()]);
    prisma.review.count.mockResolvedValue(12);

    await expect(
      repository.listByProduct(IDS.product, 10, 5),
    ).resolves.toStrictEqual([[makeReview()], 12]);
    expect(prisma.review.findMany.mock.calls).toStrictEqual([
      [
        {
          skip: 10,
          take: 5,
          where: { productId: IDS.product },
          select,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        },
      ],
    ]);
    expect(prisma.review.count).toHaveBeenCalledWith({
      where: { productId: IDS.product },
    });
  });

  it('listOne should return the flattened review', async () => {
    prisma.review.findUnique.mockResolvedValue(makeRow());

    await expect(repository.listOne(IDS.review)).resolves.toStrictEqual(
      makeReview(),
    );
    expect(prisma.review.findUnique.mock.calls).toStrictEqual([
      [{ where: { id: IDS.review }, select }],
    ]);
  });

  it('listOne should return null when the review does not exist', async () => {
    prisma.review.findUnique.mockResolvedValue(null);

    await expect(repository.listOne(IDS.review)).resolves.toBeNull();
  });

  it.each([
    ['the comment', { rating: 4, comment: 'Bom' }, 'Bom'],
    ['null for an omitted comment', { rating: 4 }, null],
  ])(
    'create should insert the review with %s, ignoring duplicates',
    async (_, body, comment) => {
      prisma.review.createMany.mockResolvedValue({ count: 1 });

      await expect(
        repository.create(IDS.product, IDS.customer, body),
      ).resolves.toBe(true);
      expect(prisma.review.createMany.mock.calls).toStrictEqual([
        [
          {
            data: [
              {
                productId: IDS.product,
                customerId: IDS.customer,
                rating: 4,
                comment,
              },
            ],
            skipDuplicates: true,
          },
        ],
      ]);
    },
  );

  it('create should return false when the customer already reviewed the product', async () => {
    prisma.review.createMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.create(IDS.product, IDS.customer, { rating: 4 }),
    ).resolves.toBe(false);
  });

  it.each([
    ['the comment', { rating: 2, comment: 'Ruim' }, 'Ruim'],
    ['null for an omitted comment', { rating: 2 }, null],
  ])('update should store the rating and %s', async (_, body, comment) => {
    await repository.update(IDS.review, body);

    expect(prisma.review.update.mock.calls).toStrictEqual([
      [{ where: { id: IDS.review }, data: { rating: 2, comment } }],
    ]);
  });

  it('delete should remove the review by id', async () => {
    await repository.delete(IDS.review);

    expect(prisma.review.delete).toHaveBeenCalledWith({
      where: { id: IDS.review },
    });
  });
});
