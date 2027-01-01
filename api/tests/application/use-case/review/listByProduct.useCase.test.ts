import { ListByProductUseCase } from '@/application/use-case/review/listByProduct.useCase';
import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeProduct, makeReview } from '../../../helpers/fixtures';
import {
  makeProductRepository,
  makeReviewRepository,
} from '../../../helpers/mocks';

describe('review ListByProductUseCase', () => {
  const setup = () => {
    const reviewRepository = makeReviewRepository();
    const productRepository = makeProductRepository();
    const useCase = new ListByProductUseCase(
      reviewRepository,
      productRepository,
    );

    return { useCase, reviewRepository, productRepository };
  };

  it('should return the page of reviews and the total', async () => {
    const { useCase, reviewRepository, productRepository } = setup();
    const reviews = [makeReview()];
    productRepository.listOne.mockResolvedValue(makeProduct());
    reviewRepository.listByProduct.mockResolvedValue([reviews, 12]);

    await expect(useCase.execute(IDS.product, 10, 5)).resolves.toEqual({
      data: reviews,
      total: 12,
    });
    expect(productRepository.listOne).toHaveBeenCalledWith(IDS.product);
    expect(reviewRepository.listByProduct).toHaveBeenCalledWith(
      IDS.product,
      10,
      5,
    );
  });

  it('should accept the smallest skip and limit', async () => {
    const { useCase, reviewRepository, productRepository } = setup();
    productRepository.listOne.mockResolvedValue(makeProduct());
    reviewRepository.listByProduct.mockResolvedValue([[], 0]);

    await expect(useCase.execute(IDS.product, 0, 1)).resolves.toEqual({
      data: [],
      total: 0,
    });
  });

  it.each([
    ['a negative skip', -1, 10],
    ['a fractional skip', 0.5, 10],
    ['a missing skip', NaN, 10],
    ['a limit of 0', 0, 0],
    ['a negative limit', 0, -1],
    ['a fractional limit', 0, 1.5],
    ['a missing limit', 0, NaN],
    ['an infinite limit', 0, Infinity],
  ])(
    'should throw BadRequestError for %s before looking up the product',
    async (_, skip, limit) => {
      const { useCase, reviewRepository, productRepository } = setup();

      await expect(useCase.execute(IDS.product, skip, limit)).rejects.toThrow(
        new BadRequestError('skip ou limit inválido'),
      );
      expect(productRepository.listOne).not.toHaveBeenCalled();
      expect(reviewRepository.listByProduct).not.toHaveBeenCalled();
    },
  );

  it('should throw NotFoundError when the product does not exist', async () => {
    const { useCase, reviewRepository, productRepository } = setup();
    productRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.product, 0, 10)).rejects.toThrow(
      new NotFoundError('Produto não encontrado'),
    );
    expect(reviewRepository.listByProduct).not.toHaveBeenCalled();
  });
});
