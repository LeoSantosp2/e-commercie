import {
  ProductRepository,
  ProductData,
} from '@/domain/entities/product.entity';
import { CategoryRepository } from '@/domain/entities/category.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class UpdateUseCase {
  constructor(
    protected readonly productRepository: ProductRepository,
    protected readonly categoryRepository: CategoryRepository,
  ) {}

  async execute(id: string, body: ProductData) {
    const product = await this.productRepository.listOne(id);
    const category = await this.categoryRepository.listOne(body.categoryId);

    if (!product) {
      throw new NotFoundError('Produto não encontrado');
    }

    if (!category) {
      throw new NotFoundError('Categoria não encontrada');
    }

    await this.productRepository.update(id, body);
  }
}
