import { CreateUseCase } from '@/application/use-case/image/create.useCase';
import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeProduct } from '../../../helpers/fixtures';
import {
  makeImageRepository,
  makeImageStorage,
  makeProductRepository,
} from '../../../helpers/mocks';

const storageKeys = ['a.jpg', 'b.png'];

describe('image CreateUseCase', () => {
  const setup = () => {
    const imageRepository = makeImageRepository();
    const productRepository = makeProductRepository();
    const imageStorage = makeImageStorage();
    const useCase = new CreateUseCase(
      imageRepository,
      productRepository,
      imageStorage,
    );

    return { useCase, imageRepository, productRepository, imageStorage };
  };

  it('should register the images of an existing product', async () => {
    const mocks = setup();
    mocks.productRepository.listOne.mockResolvedValue(makeProduct());

    await mocks.useCase.execute(IDS.product, storageKeys);

    expect(mocks.productRepository.listOne).toHaveBeenCalledWith(IDS.product);
    expect(mocks.imageRepository.createMany).toHaveBeenCalledWith(
      IDS.product,
      storageKeys,
    );
    expect(mocks.imageStorage.delete).not.toHaveBeenCalled();
  });

  it('should throw BadRequestError when no image is sent', async () => {
    const mocks = setup();

    await expect(mocks.useCase.execute(IDS.product, [])).rejects.toThrow(
      new BadRequestError('Envie ao menos uma imagem'),
    );
    expect(mocks.productRepository.listOne).not.toHaveBeenCalled();
    expect(mocks.imageStorage.delete).not.toHaveBeenCalled();
  });

  it('should delete the saved files when the product does not exist', async () => {
    const mocks = setup();
    mocks.productRepository.listOne.mockResolvedValue(null);

    await expect(
      mocks.useCase.execute(IDS.product, storageKeys),
    ).rejects.toThrow(new NotFoundError('Produto não encontrado'));
    expect(mocks.imageRepository.createMany).not.toHaveBeenCalled();
    expect(mocks.imageStorage.delete).toHaveBeenCalledWith(storageKeys);
  });

  it('should delete the saved files when the repository fails', async () => {
    const mocks = setup();
    const failure = new Error('database error');
    mocks.productRepository.listOne.mockResolvedValue(makeProduct());
    mocks.imageRepository.createMany.mockRejectedValue(failure);

    await expect(mocks.useCase.execute(IDS.product, storageKeys)).rejects.toBe(
      failure,
    );
    expect(mocks.imageStorage.delete).toHaveBeenCalledWith(storageKeys);
  });
});
