import prisma from '../config/prisma';

import {
  ProductRepository,
  ProductData,
  ProductFilters,
} from '@/domain/entities/product.entity';

export class PrismaProductRepository implements ProductRepository {
  async listAll(skip: number, limit: number, filters: ProductFilters) {
    const where = {
      ...(filters.categoryId && { categoryId: filters.categoryId }),
    };

    return await prisma.$transaction([
      prisma.product.findMany({
        skip: skip,
        take: limit,
        where: where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      prisma.product.count({
        where: where,
      }),
    ]);
  }

  async create(newProduct: ProductData) {
    await prisma.product.create({ data: newProduct });
  }
}
