import { ProductRepository } from '@/domain/entities/product.entity';
import { ImageRepository, ImageStorage } from '@/domain/entities/image.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class DeleteUseCase {
  constructor(
    protected readonly productRepository: ProductRepository,
    protected readonly imageRepository: ImageRepository,
    protected readonly imageStorage: ImageStorage,
  ) {}

  async execute(id: string) {
    const product = await this.productRepository.listOne(id);

    if (!product) {
      throw new NotFoundError('Produto não encontrado');
    }

    // O banco remove as imagens em cascata, mas não os arquivos
    const images = await this.imageRepository.listByProduct(id);

    await this.productRepository.delete(id);
    await this.imageStorage.delete(images.map((image) => image.storageKey));
  }
}
