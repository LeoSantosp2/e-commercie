import {
  CategoryRepository,
  CategoryData,
} from '@/domain/entities/category.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class UpdateUseCase {
  constructor(protected readonly categoryRepository: CategoryRepository) {}

  async execute(id: string, body: CategoryData) {
    const category = await this.categoryRepository.listOne(id);

    if (!category) {
      throw new NotFoundError('Categoria não encontrada');
    }

    await this.categoryRepository.update(id, body);
  }
}
