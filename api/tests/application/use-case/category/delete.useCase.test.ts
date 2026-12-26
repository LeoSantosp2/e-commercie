import { DeleteUseCase } from '@/application/use-case/category/delete.useCase';
import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCategory } from '../../../helpers/fixtures';
import { makeCategoryRepository } from '../../../helpers/mocks';

describe('category DeleteUseCase', () => {
  const setup = () => {
    const categoryRepository = makeCategoryRepository();
    const useCase = new DeleteUseCase(categoryRepository);

    return { useCase, categoryRepository };
  };

  it('should delete a category without products', async () => {
    const { useCase, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(makeCategory());
    categoryRepository.hasProducts.mockResolvedValue(false);

    await useCase.execute(IDS.category);

    expect(categoryRepository.hasProducts).toHaveBeenCalledWith(IDS.category);
    expect(categoryRepository.delete).toHaveBeenCalledWith(IDS.category);
  });

  it('should throw NotFoundError when the category does not exist', async () => {
    const { useCase, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.category)).rejects.toThrow(
      new NotFoundError('Categoria não encontrada'),
    );
    expect(categoryRepository.delete).not.toHaveBeenCalled();
  });

  it('should throw BadRequestError when the category has products', async () => {
    const { useCase, categoryRepository } = setup();
    categoryRepository.listOne.mockResolvedValue(makeCategory());
    categoryRepository.hasProducts.mockResolvedValue(true);

    await expect(useCase.execute(IDS.category)).rejects.toThrow(
      new BadRequestError(
        'Não é possível excluir uma categoria que possui produtos vinculados',
      ),
    );
    expect(categoryRepository.delete).not.toHaveBeenCalled();
  });
});
