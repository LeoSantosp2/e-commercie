import { ImageRepository, ImageData } from '@/domain/entities/image.entity';

import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

export class UpdateUseCase {
  constructor(protected readonly imageRepository: ImageRepository) {}

  async execute(id: string, body: ImageData) {
    const image = await this.imageRepository.listOne(id);

    if (!image) {
      throw new NotFoundError('Imagem não encontrada');
    }

    if (image.isPrimary && !body.isPrimary) {
      throw new BadRequestError(
        'Para trocar a imagem principal, defina outra imagem como principal',
      );
    }

    await this.imageRepository.update(id, body);
  }
}
