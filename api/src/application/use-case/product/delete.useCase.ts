import { ProductRepository } from '@/domain/entities/product.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class DeleteUseCase {
  constructor(protected readonly productRepository: ProductRepository) {}

  async execute(id: string) {
    const product = await this.productRepository.listOne(id);

    if (!product) {
      throw new NotFoundError('Produto não encontrado');
    }

    await this.productRepository.delete(id);
  }
}
