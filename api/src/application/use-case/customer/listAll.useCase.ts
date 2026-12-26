import { CustomerRepository } from '@/domain/entities/customer.entity';

export class ListAllUseCase {
  constructor(protected readonly customerRepository: CustomerRepository) {}

  async execute() {
    return await this.customerRepository.listAll();
  }
}
