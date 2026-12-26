import { ListAllUseCase } from '@/application/use-case/category/listAll.useCase';

import { makeCategory } from '../../../helpers/fixtures';
import { makeCategoryRepository } from '../../../helpers/mocks';

describe('category ListAllUseCase', () => {
  it('should return every category', async () => {
    const categoryRepository = makeCategoryRepository();
    const categories = [makeCategory()];
    categoryRepository.listAll.mockResolvedValue(categories);

    const result = await new ListAllUseCase(categoryRepository).execute();

    expect(result).toBe(categories);
  });
});
