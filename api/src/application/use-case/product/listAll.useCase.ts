import {
  ProductRepository,
  ProductFilters,
} from '@/domain/entities/product.entity';
import { CategoryRepository } from '@/domain/entities/category.entity';

import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

export class ListAllUseCase {
  constructor(
    protected readonly productRepository: ProductRepository,
    protected readonly categoryRepository: CategoryRepository,
  ) {}

  async execute(skip: number, limit: number, filters: ProductFilters) {
    if (!Number.isInteger(skip) || !Number.isInteger(limit)) {
      throw new BadRequestError('skip ou limit inválido');
    }

    if (filters.categoryId) {
      const category = await this.categoryRepository.listOne(
        filters.categoryId,
      );

      if (!category) {
        throw new NotFoundError('Categoria não encontrada');
      }
    }

    const data = await this.productRepository.listAll(skip, limit, filters);

    return {
      data: data[0],
      total: data[1],
    };
  }
}
