import {
  AddressRepository,
  AddressData,
} from '@/domain/entities/address.entity';
import { CustomerRepository } from '@/domain/entities/customer.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class CreateUseCase {
  constructor(
    protected readonly addressRepository: AddressRepository,
    protected readonly customerRepository: CustomerRepository,
  ) {}

  async execute(customerId: string, body: AddressData) {
    const customer = await this.customerRepository.listOne(customerId);

    if (!customer) {
      throw new NotFoundError('Cliente não encontrado');
    }

    await this.addressRepository.create(customerId, body);
  }
}
