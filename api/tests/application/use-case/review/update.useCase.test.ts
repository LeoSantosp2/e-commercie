import { UpdateUseCase } from '@/application/use-case/review/update.useCase';
import { ForbiddenError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeReview } from '../../../helpers/fixtures';
import { makeReviewRepository } from '../../../helpers/mocks';

describe('review UpdateUseCase', () => {
  const body = { rating: 2, comment: 'Mudei de ideia' };

  const setup = () => {
    const reviewRepository = makeReviewRepository();
    const useCase = new UpdateUseCase(reviewRepository);

    return { useCase, reviewRepository };
  };

  it('should update the review of its author', async () => {
    const { useCase, reviewRepository } = setup();
    reviewRepository.listOne.mockResolvedValue(makeReview());

    await useCase.execute(IDS.review, IDS.customer, body);

    expect(reviewRepository.listOne).toHaveBeenCalledWith(IDS.review);
    expect(reviewRepository.update).toHaveBeenCalledWith(IDS.review, body);
  });

  it('should throw NotFoundError when the review does not exist', async () => {
    const { useCase, reviewRepository } = setup();
    reviewRepository.listOne.mockResolvedValue(null);

    await expect(
      useCase.execute(IDS.review, IDS.customer, body),
    ).rejects.toThrow(new NotFoundError('Avaliação não encontrada'));
    expect(reviewRepository.update).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenError when the user is not the author', async () => {
    const { useCase, reviewRepository } = setup();
    reviewRepository.listOne.mockResolvedValue(makeReview());

    await expect(useCase.execute(IDS.review, IDS.user, body)).rejects.toThrow(
      new ForbiddenError('Acesso negado'),
    );
    expect(reviewRepository.update).not.toHaveBeenCalled();
  });
});
