import {
  EmployeeRepository,
  EmployeeData,
} from '@/domain/entities/employee.entity';

import { PasswordHasher } from '@/domain/providers/password.hasher';

import { ConflictError } from '@/domain/errors/app.error';

export class CreateUseCase {
  constructor(
    protected readonly employeeRepository: EmployeeRepository,
    protected readonly passwordHasher: PasswordHasher,
  ) {}

  async execute({ password, ...body }: EmployeeData) {
    if (await this.employeeRepository.existsByEmail(body.email)) {
      throw new ConflictError('E-mail já cadastrado');
    }

    const passwordHash = await this.passwordHasher.hash(password);

    await this.employeeRepository.create({ ...body, passwordHash });
  }
}
