import { CategoryRepository } from '@/domain/entities/category.entity';

import { BadRequestError, NotFoundError } from '@/domain/errors/app.error';

export class DeleteUseCase {
  constructor(protected readonly categoryRepository: CategoryRepository) {}

  async execute(id: string) {
    const category = await this.categoryRepository.listOne(id);

    if (!category) {
      throw new NotFoundError('Categoria não encontrada');
    }

    if (await this.categoryRepository.hasProducts(id)) {
      throw new BadRequestError(
        'Não é possível excluir uma categoria que possui produtos vinculados',
      );
    }

    await this.categoryRepository.delete(id);
  }
}
