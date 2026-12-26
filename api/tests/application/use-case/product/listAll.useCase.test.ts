import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCategory, makeProduct } from '../../../helpers/fixtures';
import {
  makeCategoryRepository,
  makeProductRepository,
} from '../../../helpers/mocks';

describe('product ListAllUseCase', () => {
  const setup = () => {
    const productRepository = makeProductRepository();
    const categoryRepository = makeCategoryRepository();
    const useCase = new ListAllUseCase(productRepository, categoryRepository);

    return { useCase, productRepository, categoryRepository };
  };

  it('should return the page and the total without filters', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    const products = [makeProduct()];
    const filters = { categoryId: '' };
    productRepository.listAll.mockResolvedValue([products, 1]);

    const result = await useCase.execute(0, 10, filters);

    expect(result).toEqual({ data: products, total: 1 });
    expect(categoryRepository.listOne).not.toHaveBeenCalled();
    expect(productRepository.listAll).toHaveBeenCalledWith(0, 10, filters);
  });

  it('should validate the category when filtering by it', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    const filters = { categoryId: IDS.category };
    categoryRepository.listOne.mockResolvedValue(makeCategory());
    productRepository.listAll.mockResolvedValue([[], 0]);

    const result = await useCase.execute(10, 5, filters);

    expect(result).toEqual({ data: [], total: 0 });
    expect(categoryRepository.listOne).toHaveBeenCalledWith(IDS.category);
    expect(productRepository.listAll).toHaveBeenCalledWith(10, 5, filters);
  });

  it('should throw NotFoundError when the filtered category does not exist', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(null);

    await expect(
      useCase.execute(0, 10, { categoryId: IDS.category }),
    ).rejects.toThrow(new NotFoundError('Categoria não encontrada'));
    expect(productRepository.listAll).not.toHaveBeenCalled();
  });

  it.each([
    [1.5, 10],
    [0, Number.NaN],
  ])(
    'should throw BadRequestError for skip=%p and limit=%p',
    async (skip, limit) => {
      const { useCase, productRepository } = setup();

      await expect(
        useCase.execute(skip, limit, { categoryId: '' }),
      ).rejects.toThrow(new BadRequestError('skip ou limit inválido'));
      expect(productRepository.listAll).not.toHaveBeenCalled();
    },
  );
});
