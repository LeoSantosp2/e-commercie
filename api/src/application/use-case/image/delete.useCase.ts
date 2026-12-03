import { ImageRepository, ImageStorage } from '@/domain/entities/image.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class DeleteUseCase {
  constructor(
    protected readonly imageRepository: ImageRepository,
    protected readonly imageStorage: ImageStorage,
  ) {}

  async execute(id: string) {
    const image = await this.imageRepository.listOne(id);

    if (!image) {
      throw new NotFoundError('Imagem não encontrada');
    }

    await this.imageRepository.delete(id);
    await this.imageStorage.delete([image.storageKey]);
  }
}
