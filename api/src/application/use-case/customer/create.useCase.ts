import {
  CustomerRepository,
  CustomerData,
} from '@/domain/entities/customer.entity';

import { PasswordHasher } from '@/domain/providers/password.hasher';

import { ConflictError } from '@/domain/errors/app.error';

export class CreateUseCase {
  constructor(
    protected readonly customerRepository: CustomerRepository,
    protected readonly passwordHasher: PasswordHasher,
  ) {}

  async execute({ password, ...body }: CustomerData) {
    if (await this.customerRepository.existsByEmail(body.email)) {
      throw new ConflictError('E-mail já cadastrado');
    }

    if (body.cpf && (await this.customerRepository.existsByCpf(body.cpf))) {
      throw new ConflictError('CPF já cadastrado');
    }

    const passwordHash = await this.passwordHasher.hash(password);

    await this.customerRepository.create({ ...body, passwordHash });
  }
}
