import { CreateUseCase } from '@/application/use-case/review/create.useCase';
import { ConflictError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeProduct } from '../../../helpers/fixtures';
import {
  makeProductRepository,
  makeReviewRepository,
} from '../../../helpers/mocks';

describe('review CreateUseCase', () => {
  const body = { rating: 5, comment: 'Produto excelente' };

  const setup = () => {
    const reviewRepository = makeReviewRepository();
    const productRepository = makeProductRepository();
    const useCase = new CreateUseCase(reviewRepository, productRepository);

    return { useCase, reviewRepository, productRepository };
  };

  it('should create the review of the customer for the product', async () => {
    const { useCase, reviewRepository, productRepository } = setup();
    productRepository.listOne.mockResolvedValue(makeProduct());
    reviewRepository.create.mockResolvedValue(true);

    await expect(
      useCase.execute(IDS.product, IDS.customer, body),
    ).resolves.toBeUndefined();
    expect(productRepository.listOne).toHaveBeenCalledWith(IDS.product);
    expect(reviewRepository.create).toHaveBeenCalledWith(
      IDS.product,
      IDS.customer,
      body,
    );
  });

  it('should throw NotFoundError when the product does not exist', async () => {
    const { useCase, reviewRepository, productRepository } = setup();
    productRepository.listOne.mockResolvedValue(null);

    await expect(
      useCase.execute(IDS.product, IDS.customer, body),
    ).rejects.toThrow(new NotFoundError('Produto não encontrado'));
    expect(reviewRepository.create).not.toHaveBeenCalled();
  });

  it('should throw ConflictError when the customer already reviewed the product', async () => {
    const { useCase, reviewRepository, productRepository } = setup();
    productRepository.listOne.mockResolvedValue(makeProduct());
    reviewRepository.create.mockResolvedValue(false);

    await expect(
      useCase.execute(IDS.product, IDS.customer, body),
    ).rejects.toThrow(new ConflictError('Você já avaliou este produto'));
  });
});
