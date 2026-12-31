import {
  ProductRepository,
  ProductData,
} from '@/domain/entities/product.entity';
import { CategoryRepository } from '@/domain/entities/category.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class CreateUseCase {
  constructor(
    protected readonly productRepository: ProductRepository,
    protected readonly categoryRepository: CategoryRepository,
  ) {}

  async execute(body: ProductData) {
    const category = await this.categoryRepository.listOne(body.categoryId);

    if (!category) {
      throw new NotFoundError('Categoria não encontrada');
    }

    return await this.productRepository.create(body);
  }
}
