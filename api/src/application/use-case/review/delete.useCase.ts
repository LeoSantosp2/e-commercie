import { ReviewRepository } from '@/domain/entities/review.entity';
import { EmployeeRepository } from '@/domain/entities/employee.entity';

import { ForbiddenError, NotFoundError } from '@/domain/errors/app.error';

export class DeleteUseCase {
  constructor(
    protected readonly reviewRepository: ReviewRepository,
    protected readonly employeeRepository: EmployeeRepository,
  ) {}

  async execute(id: string, userId: string) {
    const review = await this.reviewRepository.listOne(id);

    if (!review) {
      throw new NotFoundError('Avaliação não encontrada');
    }

    // Funcionários podem remover a avaliação de qualquer cliente
    if (
      review.customerId !== userId &&
      !(await this.employeeRepository.existsById(userId))
    ) {
      throw new ForbiddenError('Acesso negado');
    }

    await this.reviewRepository.delete(id);
  }
}
