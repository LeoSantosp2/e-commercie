import { EmployeeRepository } from '@/domain/entities/employee.entity';

export class ListAllUseCase {
  constructor(protected readonly employeeRepository: EmployeeRepository) {}

  async execute() {
    return await this.employeeRepository.listAll();
  }
}
