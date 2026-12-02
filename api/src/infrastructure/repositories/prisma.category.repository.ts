import prisma from '../config/prisma';

import {
  CategoryRepository,
  CategoryData,
} from '@/domain/entities/category.entity';

export class PrismaCategoryRepository implements CategoryRepository {
  async listAll() {
    return await prisma.category.findMany();
  }

  async create(newCategory: CategoryData) {
    await prisma.category.create({ data: newCategory });
  }
}
