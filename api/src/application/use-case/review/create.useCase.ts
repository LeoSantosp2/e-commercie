import { ReviewRepository, ReviewData } from '@/domain/entities/review.entity';
import { ProductRepository } from '@/domain/entities/product.entity';

import { ConflictError, NotFoundError } from '@/domain/errors/app.error';

export class CreateUseCase {
  constructor(
    protected readonly reviewRepository: ReviewRepository,
    protected readonly productRepository: ProductRepository,
  ) {}

  async execute(productId: string, customerId: string, body: ReviewData) {
    const product = await this.productRepository.listOne(productId);

    if (!product) {
      throw new NotFoundError('Produto não encontrado');
    }

    const created = await this.reviewRepository.create(
      productId,
      customerId,
      body,
    );

    if (!created) {
      throw new ConflictError('Você já avaliou este produto');
    }
  }
}
