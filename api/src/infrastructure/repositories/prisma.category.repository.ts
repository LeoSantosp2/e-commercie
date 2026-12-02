import prisma from '../config/prisma';

import { CategoryRepository } from '@/domain/entities/category.entity';

export class PrismaCategoryRepository implements CategoryRepository {
  async listAll() {
    return await prisma.category.findMany();
  }
}
