import { CreateUseCase } from '@/application/use-case/address/create.useCase';
import { AddressData } from '@/domain/entities/address.entity';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCustomer } from '../../../helpers/fixtures';
import {
  makeAddressRepository,
  makeCustomerRepository,
} from '../../../helpers/mocks';

const body: AddressData = {
  address: 'Rua das Flores',
  number: 100,
  neighborhood: 'Centro',
  zipCode: '01001000',
  city: 'São Paulo',
  state: 'SP',
};

describe('address CreateUseCase', () => {
  const setup = () => {
    const addressRepository = makeAddressRepository();
    const customerRepository = makeCustomerRepository();
    const useCase = new CreateUseCase(addressRepository, customerRepository);

    return { useCase, addressRepository, customerRepository };
  };

  it('should create the address for an existing customer', async () => {
    const { useCase, addressRepository, customerRepository } = setup();
    customerRepository.listOne.mockResolvedValue(makeCustomer());

    await useCase.execute(IDS.customer, body);

    expect(customerRepository.listOne).toHaveBeenCalledWith(IDS.customer);
    expect(addressRepository.create).toHaveBeenCalledWith(IDS.customer, body);
  });

  it('should throw NotFoundError when the customer does not exist', async () => {
    const { useCase, addressRepository, customerRepository } = setup();
    customerRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.customer, body)).rejects.toThrow(
      new NotFoundError('Cliente não encontrado'),
    );
    expect(addressRepository.create).not.toHaveBeenCalled();
  });
});
