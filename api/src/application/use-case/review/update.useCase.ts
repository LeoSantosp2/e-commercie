import { ReviewRepository, ReviewData } from '@/domain/entities/review.entity';

import { ForbiddenError, NotFoundError } from '@/domain/errors/app.error';

export class UpdateUseCase {
  constructor(protected readonly reviewRepository: ReviewRepository) {}

  async execute(id: string, userId: string, body: ReviewData) {
    const review = await this.reviewRepository.listOne(id);

    if (!review) {
      throw new NotFoundError('Avaliação não encontrada');
    }

    if (review.customerId !== userId) {
      throw new ForbiddenError('Acesso negado');
    }

    await this.reviewRepository.update(id, body);
  }
}
