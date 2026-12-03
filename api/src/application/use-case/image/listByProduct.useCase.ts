import { ImageRepository } from '@/domain/entities/image.entity';
import { ProductRepository } from '@/domain/entities/product.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class ListByProductUseCase {
  constructor(
    protected readonly imageRepository: ImageRepository,
    protected readonly productRepository: ProductRepository,
  ) {}

  async execute(productId: string) {
    const product = await this.productRepository.listOne(productId);

    if (!product) {
      throw new NotFoundError('Produto não encontrado');
    }

    return await this.imageRepository.listByProduct(productId);
  }
}
