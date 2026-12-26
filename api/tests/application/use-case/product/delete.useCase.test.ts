import { DeleteUseCase } from '@/application/use-case/product/delete.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeImage, makeProduct } from '../../../helpers/fixtures';
import {
  makeImageRepository,
  makeImageStorage,
  makeProductRepository,
} from '../../../helpers/mocks';

describe('product DeleteUseCase', () => {
  const setup = () => {
    const productRepository = makeProductRepository();
    const imageRepository = makeImageRepository();
    const imageStorage = makeImageStorage();
    const useCase = new DeleteUseCase(
      productRepository,
      imageRepository,
      imageStorage,
    );

    return { useCase, productRepository, imageRepository, imageStorage };
  };

  it('should delete the product and the files of its images', async () => {
    const mocks = setup();
    mocks.productRepository.listOne.mockResolvedValue(makeProduct());
    mocks.imageRepository.listByProduct.mockResolvedValue([
      makeImage({ storageKey: 'a.jpg' }),
      makeImage({ storageKey: 'b.png' }),
    ]);

    await mocks.useCase.execute(IDS.product);

    expect(mocks.imageRepository.listByProduct).toHaveBeenCalledWith(
      IDS.product,
    );
    expect(mocks.productRepository.delete).toHaveBeenCalledWith(IDS.product);
    expect(mocks.imageStorage.delete).toHaveBeenCalledWith(['a.jpg', 'b.png']);
  });

  it('should throw NotFoundError when the product does not exist', async () => {
    const mocks = setup();
    mocks.productRepository.listOne.mockResolvedValue(null);

    await expect(mocks.useCase.execute(IDS.product)).rejects.toThrow(
      new NotFoundError('Produto não encontrado'),
    );
    expect(mocks.productRepository.delete).not.toHaveBeenCalled();
    expect(mocks.imageStorage.delete).not.toHaveBeenCalled();
  });
});
