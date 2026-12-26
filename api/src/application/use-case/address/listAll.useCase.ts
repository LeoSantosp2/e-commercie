import { AddressRepository } from '@/domain/entities/address.entity';

export class ListAllUseCase {
  constructor(protected readonly addressRepository: AddressRepository) {}

  async execute(customerId: string) {
    return await this.addressRepository.listAll(customerId);
  }
}
