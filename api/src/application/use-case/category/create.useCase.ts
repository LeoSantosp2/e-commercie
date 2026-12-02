import {
  CategoryRepository,
  CategoryData,
} from '@/domain/entities/category.entity';

export class CreateUseCase {
  constructor(protected readonly categoryRepository: CategoryRepository) {}

  async execute(body: CategoryData) {
    await this.categoryRepository.create(body);
  }
}
