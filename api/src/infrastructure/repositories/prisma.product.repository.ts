import prisma from '../config/prisma';
import { Prisma } from '../../generated/prisma/client';

import {
  ProductRepository,
  ProductData,
  ProductFilters,
  removeAccents,
} from '@/domain/entities/product.entity';

// O enum é ordenado pela declaração no banco: P, M, G e GG
const include = {
  stocks: {
    select: { size: true, quantity: true },
    orderBy: { size: 'asc' },
  },
} satisfies Prisma.ProductInclude;

// O searchName existe apenas para a busca e não faz parte do produto retornado
const omit = { searchName: true } satisfies Prisma.ProductOmit;

// O Prisma não escapa os curingas do LIKE (%, _ e \) no contains
const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&');

// Acrescenta a média e a quantidade de avaliações com uma única consulta
const withRatings = async <T extends { id: string }>(products: T[]) => {
  const ratings = await prisma.review.groupBy({
    by: ['productId'],
    where: { productId: { in: products.map((product) => product.id) } },
    _avg: { rating: true },
    _count: true,
  });
  const ratingByProduct = new Map(
    ratings.map((rating) => [rating.productId, rating]),
  );

  return products.map((product) => {
    const rating = ratingByProduct.get(product.id);
    const average = rating?._avg.rating ?? null;

    return {
      ...product,
      averageRating: average === null ? null : Math.round(average * 10) / 10,
      reviewCount: rating?._count ?? 0,
    };
  });
};

export class PrismaProductRepository implements ProductRepository {
  async listAll(
    skip: number,
    limit: number,
    filters: ProductFilters,
  ): ReturnType<ProductRepository['listAll']> {
    const { categoryId, size, minPrice, maxPrice, name } = filters;
    const price = {
      ...(minPrice !== undefined && { gte: minPrice }),
      ...(maxPrice !== undefined && { lte: maxPrice }),
    };

    const where: Prisma.ProductWhereInput = {
      ...(categoryId && { categoryId }),
      ...(size && { stocks: { some: { size, quantity: { gt: 0 } } } }),
      ...(Object.keys(price).length > 0 && { price }),
      ...(name && {
        searchName: {
          contains: escapeLike(removeAccents(name)),
          mode: 'insensitive',
        },
      }),
    };

    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        skip: skip,
        take: limit,
        where: where,
        include,
        omit,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      prisma.product.count({
        where: where,
      }),
    ]);

    return [await withRatings(products), total];
  }

  async listOne(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      include,
      omit,
    });

    if (!product) return null;

    const [productWithRating] = await withRatings([product]);

    return productWithRating ?? null;
  }

  async create({ stocks, ...product }: ProductData) {
    const { id } = await prisma.product.create({
      data: {
        ...product,
        searchName: removeAccents(product.name),
        stocks: { create: stocks },
      },
      select: { id: true },
    });

    return id;
  }

  async update(id: string, { stocks, ...product }: ProductData) {
    await prisma.product.update({
      data: {
        ...product,
        searchName: removeAccents(product.name),
        // Substitui o estoque: remove os tamanhos omitidos e grava os demais
        stocks: {
          deleteMany: { size: { notIn: stocks.map((stock) => stock.size) } },
          upsert: stocks.map(({ size, quantity }) => ({
            where: { productId_size: { productId: id, size } },
            create: { size, quantity },
            update: { quantity },
          })),
        },
      },
      where: { id },
    });
  }

  async delete(id: string) {
    await prisma.product.delete({ where: { id } });
  }
}
