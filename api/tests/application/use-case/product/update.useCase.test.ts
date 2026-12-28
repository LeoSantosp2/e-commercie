import { UpdateUseCase } from '@/application/use-case/product/update.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCategory, makeProduct } from '../../../helpers/fixtures';
import {
  makeCategoryRepository,
  makeProductRepository,
} from '../../../helpers/mocks';

const body = {
  name: 'Notebook Pro',
  description: 'Notebook com 32GB de RAM',
  price: 799990,
  categoryId: IDS.category,
  stocks: [
    { size: 'P' as const, quantity: 10 },
    { size: 'GG' as const, quantity: 0 },
  ],
};

describe('product UpdateUseCase', () => {
  const setup = () => {
    const productRepository = makeProductRepository();
    const categoryRepository = makeCategoryRepository();
    const useCase = new UpdateUseCase(productRepository, categoryRepository);

    productRepository.listOne.mockResolvedValue(makeProduct());
    categoryRepository.listOne.mockResolvedValue(makeCategory());

    return { useCase, productRepository, categoryRepository };
  };

  it('should update an existing product', async () => {
    const { useCase, productRepository, categoryRepository } = setup();

    await useCase.execute(IDS.product, body);

    expect(productRepository.listOne).toHaveBeenCalledWith(IDS.product);
    expect(categoryRepository.listOne).toHaveBeenCalledWith(IDS.category);
    expect(productRepository.update).toHaveBeenCalledWith(IDS.product, body);
  });

  it('should throw NotFoundError when the product does not exist', async () => {
    const { useCase, productRepository } = setup();
    productRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.product, body)).rejects.toThrow(
      new NotFoundError('Produto não encontrado'),
    );
    expect(productRepository.update).not.toHaveBeenCalled();
  });

  it('should throw NotFoundError when the category does not exist', async () => {
    const { useCase, productRepository, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.product, body)).rejects.toThrow(
      new NotFoundError('Categoria não encontrada'),
    );
    expect(productRepository.update).not.toHaveBeenCalled();
  });
});
