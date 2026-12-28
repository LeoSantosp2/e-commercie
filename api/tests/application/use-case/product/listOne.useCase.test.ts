import { ListOneUseCase } from '@/application/use-case/product/listOne.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeProduct } from '../../../helpers/fixtures';
import { makeProductRepository } from '../../../helpers/mocks';

describe('product ListOneUseCase', () => {
  const setup = () => {
    const productRepository = makeProductRepository();
    const useCase = new ListOneUseCase(productRepository);

    return { useCase, productRepository };
  };

  it('should return the product', async () => {
    const { useCase, productRepository } = setup();
    const product = makeProduct();
    productRepository.listOne.mockResolvedValue(product);

    await expect(useCase.execute(IDS.product)).resolves.toBe(product);
    expect(productRepository.listOne).toHaveBeenCalledWith(IDS.product);
  });

  it('should throw NotFoundError when the product does not exist', async () => {
    const { useCase, productRepository } = setup();
    productRepository.listOne.mockResolvedValue(null);

    const error = await useCase
      .execute(IDS.product)
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(NotFoundError);
    expect(error).toHaveProperty('message', 'Produto não encontrado');
  });
});
