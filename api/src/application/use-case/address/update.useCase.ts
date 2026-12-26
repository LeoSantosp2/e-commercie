import {
  AddressRepository,
  AddressData,
} from '@/domain/entities/address.entity';

import { NotFoundError } from '@/domain/errors/app.error';

export class UpdateUseCase {
  constructor(protected readonly addressRepository: AddressRepository) {}

  async execute(customerId: string, id: string, body: AddressData) {
    const address = await this.addressRepository.listOne(customerId, id);

    if (!address) {
      throw new NotFoundError('Endereço não encontrado');
    }

    await this.addressRepository.update(id, body);
  }
}
