import { CategoryRepository } from '@/domain/entities/category.entity';

export class ListAllUseCase {
  constructor(protected readonly categoryRepository: CategoryRepository) {}

  async execute() {
    return await this.categoryRepository.listAll();
  }
}
