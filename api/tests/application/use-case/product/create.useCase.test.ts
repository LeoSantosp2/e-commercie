import { CreateUseCase } from '@/application/use-case/product/create.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCategory } from '../../../helpers/fixtures';
import {
  makeCategoryRepository,
  makeProductRepository,
} from '../../../helpers/mocks';

const body = {
  name: 'Notebook',
  description: 'Notebook com 16GB de RAM',
  price: 499990,
  categoryId: IDS.category,
  stocks: [
    { size: 'P' as const, quantity: 10 },
    { size: 'GG' as const, quantity: 0 },
  ],
};

describe('product CreateUseCase', () => {
  const setup = () => {
    const productRepository = makeProductRepository();
    const categoryRepository = makeCategoryRepository();
    const useCase = new CreateUseCase(productRepository, categoryRepository);

    return { useCase, productRepository, categoryRepository };
  };

  it('should create a product in an existing category and return its id', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(makeCategory());
    productRepository.create.mockResolvedValue(IDS.product);

    await expect(useCase.execute(body)).resolves.toBe(IDS.product);
    expect(categoryRepository.listOne).toHaveBeenCalledWith(IDS.category);
    expect(productRepository.create).toHaveBeenCalledWith(body);
  });

  it('should throw NotFoundError when the category does not exist', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(body)).rejects.toThrow(
      new NotFoundError('Categoria não encontrada'),
    );
    expect(productRepository.create).not.toHaveBeenCalled();
  });
});
