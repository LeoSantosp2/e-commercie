import prisma from '../config/prisma';
import { Prisma } from '../../generated/prisma/client';

import { ReviewRepository, ReviewData } from '@/domain/entities/review.entity';

// As avaliações são públicas: do autor, somente o nome é buscado, nunca o e-mail
const selectReview = {
  id: true,
  rating: true,
  comment: true,
  productId: true,
  customerId: true,
  createdAt: true,
  updatedAt: true,
  customer: { select: { user: { select: { name: true } } } },
} satisfies Prisma.ReviewSelect;

type SelectedReview = Prisma.ReviewGetPayload<{ select: typeof selectReview }>;

const flattenCustomer = ({ customer, ...review }: SelectedReview) => ({
  ...review,
  customerName: customer.user.name,
});

export class PrismaReviewRepository implements ReviewRepository {
  async listByProduct(
    productId: string,
    skip: number,
    limit: number,
  ): ReturnType<ReviewRepository['listByProduct']> {
    const [reviews, total] = await prisma.$transaction([
      prisma.review.findMany({
        skip,
        take: limit,
        where: { productId },
        select: selectReview,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      prisma.review.count({ where: { productId } }),
    ]);

    return [reviews.map(flattenCustomer), total];
  }

  async listOne(id: string) {
    const review = await prisma.review.findUnique({
      where: { id },
      select: selectReview,
    });

    return review ? flattenCustomer(review) : null;
  }

  async create(
    productId: string,
    customerId: string,
    { rating, comment }: ReviewData,
  ) {
    // O skipDuplicates ignora a avaliação repetida, mesmo em requisições
    // simultâneas, em vez de lançar o erro da restrição única
    const { count } = await prisma.review.createMany({
      data: [{ productId, customerId, rating, comment: comment ?? null }],
      skipDuplicates: true,
    });

    return count > 0;
  }

  async update(id: string, { rating, comment }: ReviewData) {
    await prisma.review.update({
      where: { id },
      data: { rating, comment: comment ?? null },
    });
  }

  async delete(id: string) {
    await prisma.review.delete({ where: { id } });
  }
}
