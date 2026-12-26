import {
  EmployeeRepository,
  UpdateEmployeeData,
} from '@/domain/entities/employee.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class UpdateUseCase {
  constructor(protected readonly employeeRepository: EmployeeRepository) {}

  async execute(id: string, body: UpdateEmployeeData) {
    const employee = await this.employeeRepository.listOne(id);

    if (!employee) {
      throw new NotFoundError('Funcionário não encontrado');
    }

    await this.employeeRepository.update(id, body);
  }
}
