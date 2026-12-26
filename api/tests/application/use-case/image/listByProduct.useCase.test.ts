import { ListByProductUseCase } from '@/application/use-case/image/listByProduct.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeImage, makeProduct } from '../../../helpers/fixtures';
import {
  makeImageRepository,
  makeProductRepository,
} from '../../../helpers/mocks';

describe('image ListByProductUseCase', () => {
  const setup = () => {
    const imageRepository = makeImageRepository();
    const productRepository = makeProductRepository();
    const useCase = new ListByProductUseCase(
      imageRepository,
      productRepository,
    );

    return { useCase, imageRepository, productRepository };
  };

  it('should return the images of the product', async () => {
    const { useCase, imageRepository, productRepository } = setup();
    const images = [makeImage()];
    productRepository.listOne.mockResolvedValue(makeProduct());
    imageRepository.listByProduct.mockResolvedValue(images);

    await expect(useCase.execute(IDS.product)).resolves.toBe(images);
    expect(imageRepository.listByProduct).toHaveBeenCalledWith(IDS.product);
  });

  it('should throw NotFoundError when the product does not exist', async () => {
    const { useCase, imageRepository, productRepository } = setup();
    productRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.product)).rejects.toThrow(
      new NotFoundError('Produto não encontrado'),
    );
    expect(imageRepository.listByProduct).not.toHaveBeenCalled();
  });
});
