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

export class PrismaProductRepository implements ProductRepository {
  async listAll(skip: number, limit: number, filters: ProductFilters) {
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

    return await prisma.$transaction([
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
  }

  async listOne(id: string) {
    return await prisma.product.findUnique({ where: { id }, include, omit });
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
