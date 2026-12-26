import { ListOneUseCase } from '@/application/use-case/category/listOne.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCategory } from '../../../helpers/fixtures';
import { makeCategoryRepository } from '../../../helpers/mocks';

describe('category ListOneUseCase', () => {
  const setup = () => {
    const categoryRepository = makeCategoryRepository();
    const useCase = new ListOneUseCase(categoryRepository);

    return { useCase, categoryRepository };
  };

  it('should return the category', async () => {
    const { useCase, categoryRepository } = setup();
    const category = makeCategory();
    categoryRepository.listOne.mockResolvedValue(category);

    await expect(useCase.execute(IDS.category)).resolves.toBe(category);
    expect(categoryRepository.listOne).toHaveBeenCalledWith(IDS.category);
  });

  it('should throw NotFoundError when the category does not exist', async () => {
    const { useCase, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.category)).rejects.toThrow(
      new NotFoundError('Categoria não encontrada'),
    );
  });
});
