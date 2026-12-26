import {
  CustomerRepository,
  UpdateCustomerData,
} from '@/domain/entities/customer.entity';

import { NotFoundError, ConflictError } from '@/domain/errors/app.error';

export class UpdateUseCase {
  constructor(protected readonly customerRepository: CustomerRepository) {}

  async execute(id: string, body: UpdateCustomerData) {
    const customer = await this.customerRepository.listOne(id);

    if (!customer) {
      throw new NotFoundError('Cliente não encontrado');
    }

    if (body.cpf && (await this.customerRepository.existsByCpf(body.cpf, id))) {
      throw new ConflictError('CPF já cadastrado');
    }

    await this.customerRepository.update(id, body);
  }
}
