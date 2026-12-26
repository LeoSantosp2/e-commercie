import { CreateUseCase } from '@/application/use-case/category/create.useCase';

import { makeCategoryRepository } from '../../../helpers/mocks';

describe('category CreateUseCase', () => {
  it('should create the category', async () => {
    const categoryRepository = makeCategoryRepository();
    const body = { name: 'Eletrônicos' };

    await new CreateUseCase(categoryRepository).execute(body);

    expect(categoryRepository.create).toHaveBeenCalledWith(body);
  });
});
