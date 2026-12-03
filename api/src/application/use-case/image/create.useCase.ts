import { ImageRepository, ImageStorage } from '@/domain/entities/image.entity';
import { ProductRepository } from '@/domain/entities/product.entity';

import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

export class CreateUseCase {
  constructor(
    protected readonly imageRepository: ImageRepository,
    protected readonly productRepository: ProductRepository,
    protected readonly imageStorage: ImageStorage,
  ) {}

  async execute(productId: string, storageKeys: string[]) {
    if (storageKeys.length === 0) {
      throw new BadRequestError('Envie ao menos uma imagem');
    }

    try {
      const product = await this.productRepository.listOne(productId);

      if (!product) {
        throw new NotFoundError('Produto não encontrado');
      }

      await this.imageRepository.createMany(productId, storageKeys);
    } catch (error) {
      // Os arquivos já foram salvos antes de chegar aqui
      await this.imageStorage.delete(storageKeys);

      throw error;
    }
  }
}
