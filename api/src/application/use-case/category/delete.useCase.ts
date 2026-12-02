import { CategoryRepository } from '@/domain/entities/category.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class DeleteUseCase {
  constructor(protected readonly categoryRepository: CategoryRepository) {}

  async execute(id: string) {
    const category = await this.categoryRepository.listOne(id);

    if (!category) {
      throw new NotFoundError('Categoria não encontrada');
    }

    await this.categoryRepository.delete(id);
  }
}
