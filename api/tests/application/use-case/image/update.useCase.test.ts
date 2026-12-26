import { UpdateUseCase } from '@/application/use-case/image/update.useCase';
import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeImage } from '../../../helpers/fixtures';
import { makeImageRepository } from '../../../helpers/mocks';

describe('image UpdateUseCase', () => {
  const setup = () => {
    const imageRepository = makeImageRepository();
    const useCase = new UpdateUseCase(imageRepository);

    return { useCase, imageRepository };
  };

  it.each([
    ['a secondary image to primary', false, true],
    ['a secondary image position', false, false],
    ['the primary image keeping it primary', true, true],
  ])('should update %s', async (_label, currentIsPrimary, isPrimary) => {
    const { useCase, imageRepository } = setup();
    const body = { position: 2, isPrimary };
    imageRepository.listOne.mockResolvedValue(
      makeImage({ isPrimary: currentIsPrimary }),
    );

    await useCase.execute(IDS.image, body);

    expect(imageRepository.update).toHaveBeenCalledWith(IDS.image, body);
  });

  it('should throw NotFoundError when the image does not exist', async () => {
    const { useCase, imageRepository } = setup();
    imageRepository.listOne.mockResolvedValue(null);

    await expect(
      useCase.execute(IDS.image, { position: 0, isPrimary: true }),
    ).rejects.toThrow(new NotFoundError('Imagem não encontrada'));
    expect(imageRepository.update).not.toHaveBeenCalled();
  });

  it('should throw BadRequestError when unsetting the primary image', async () => {
    const { useCase, imageRepository } = setup();
    imageRepository.listOne.mockResolvedValue(makeImage({ isPrimary: true }));

    await expect(
      useCase.execute(IDS.image, { position: 0, isPrimary: false }),
    ).rejects.toThrow(
      new BadRequestError(
        'Para trocar a imagem principal, defina outra imagem como principal',
      ),
    );
    expect(imageRepository.update).not.toHaveBeenCalled();
  });
});
