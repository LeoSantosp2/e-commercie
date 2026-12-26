import { UpdateUseCase } from '@/application/use-case/category/update.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCategory } from '../../../helpers/fixtures';
import { makeCategoryRepository } from '../../../helpers/mocks';

const body = { name: 'Informática' };

describe('category UpdateUseCase', () => {
  const setup = () => {
    const categoryRepository = makeCategoryRepository();
    const useCase = new UpdateUseCase(categoryRepository);

    return { useCase, categoryRepository };
  };

  it('should update an existing category', async () => {
    const { useCase, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(makeCategory());

    await useCase.execute(IDS.category, body);

    expect(categoryRepository.update).toHaveBeenCalledWith(IDS.category, body);
  });

  it('should throw NotFoundError when the category does not exist', async () => {
    const { useCase, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.category, body)).rejects.toThrow(
      new NotFoundError('Categoria não encontrada'),
    );
    expect(categoryRepository.update).not.toHaveBeenCalled();
  });
});
