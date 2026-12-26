import { EmployeeRepository } from '@/domain/entities/employee.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class DeleteUseCase {
  constructor(protected readonly employeeRepository: EmployeeRepository) {}

  async execute(id: string) {
    const employee = await this.employeeRepository.listOne(id);

    if (!employee) {
      throw new NotFoundError('Funcionário não encontrado');
    }

    await this.employeeRepository.delete(id);
  }
}
