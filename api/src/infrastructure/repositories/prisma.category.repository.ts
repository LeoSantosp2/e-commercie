import prisma from '../config/prisma';

import {
  CategoryRepository,
  CategoryData,
} from '@/domain/entities/category.entity';

export class PrismaCategoryRepository implements CategoryRepository {
  async listAll() {
    return await prisma.category.findMany();
  }

  async listOne(id: string) {
    return await prisma.category.findUnique({ where: { id } });
  }

  async create(newCategory: CategoryData) {
    await prisma.category.create({ data: newCategory });
  }

  async update(id: string, category: CategoryData) {
    await prisma.category.update({ data: category, where: { id } });
  }

  async delete(id: string) {
    await prisma.category.delete({ where: { id } });
  }

  async hasProducts(id: string) {
    return (await prisma.product.count({ where: { categoryId: id } })) > 0;
  }
}
