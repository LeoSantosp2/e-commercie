import { ReviewRepository } from '@/domain/entities/review.entity';
import { ProductRepository } from '@/domain/entities/product.entity';

import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

export class ListByProductUseCase {
  constructor(
    protected readonly reviewRepository: ReviewRepository,
    protected readonly productRepository: ProductRepository,
  ) {}

  async execute(productId: string, skip: number, limit: number) {
    if (
      !Number.isInteger(skip) ||
      !Number.isInteger(limit) ||
      skip < 0 ||
      limit < 1
    ) {
      throw new BadRequestError('skip ou limit inválido');
    }

    const product = await this.productRepository.listOne(productId);

    if (!product) {
      throw new NotFoundError('Produto não encontrado');
    }

    const [data, total] = await this.reviewRepository.listByProduct(
      productId,
      skip,
      limit,
    );

    return { data, total };
  }
}
