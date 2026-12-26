import { CustomerRepository } from '@/domain/entities/customer.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class DeleteUseCase {
  constructor(protected readonly customerRepository: CustomerRepository) {}

  async execute(id: string) {
    const customer = await this.customerRepository.listOne(id);

    if (!customer) {
      throw new NotFoundError('Cliente não encontrado');
    }

    await this.customerRepository.delete(id);
  }
}
