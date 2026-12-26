import { DeleteUseCase } from '@/application/use-case/image/delete.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeImage } from '../../../helpers/fixtures';
import { makeImageRepository, makeImageStorage } from '../../../helpers/mocks';

describe('image DeleteUseCase', () => {
  const setup = () => {
    const imageRepository = makeImageRepository();
    const imageStorage = makeImageStorage();
    const useCase = new DeleteUseCase(imageRepository, imageStorage);

    return { useCase, imageRepository, imageStorage };
  };

  it('should delete the image record and its file', async () => {
    const { useCase, imageRepository, imageStorage } = setup();
    imageRepository.listOne.mockResolvedValue(makeImage());

    await useCase.execute(IDS.image);

    expect(imageRepository.delete).toHaveBeenCalledWith(IDS.image);
    expect(imageStorage.delete).toHaveBeenCalledWith(['image.jpg']);
  });

  it('should throw NotFoundError when the image does not exist', async () => {
    const { useCase, imageRepository, imageStorage } = setup();
    imageRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.image)).rejects.toThrow(
      new NotFoundError('Imagem não encontrada'),
    );
    expect(imageRepository.delete).not.toHaveBeenCalled();
    expect(imageStorage.delete).not.toHaveBeenCalled();
  });
});
