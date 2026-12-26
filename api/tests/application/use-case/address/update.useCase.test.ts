import { UpdateUseCase } from '@/application/use-case/address/update.useCase';
import { AddressData } from '@/domain/entities/address.entity';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeAddress } from '../../../helpers/fixtures';
import { makeAddressRepository } from '../../../helpers/mocks';

const body: AddressData = {
  address: 'Avenida Paulista',
  number: 1000,
  complement: 'Sala 5',
  neighborhood: 'Bela Vista',
  zipCode: '01310100',
  city: 'São Paulo',
  state: 'SP',
};

describe('address UpdateUseCase', () => {
  const setup = () => {
    const addressRepository = makeAddressRepository();
    const useCase = new UpdateUseCase(addressRepository);

    return { useCase, addressRepository };
  };

  it('should update an address that belongs to the customer', async () => {
    const { useCase, addressRepository } = setup();
    addressRepository.listOne.mockResolvedValue(makeAddress());

    await useCase.execute(IDS.customer, IDS.address, body);

    expect(addressRepository.listOne).toHaveBeenCalledWith(
      IDS.customer,
      IDS.address,
    );
    expect(addressRepository.update).toHaveBeenCalledWith(IDS.address, body);
  });

  it('should throw NotFoundError when the address is not found', async () => {
    const { useCase, addressRepository } = setup();
    addressRepository.listOne.mockResolvedValue(null);

    await expect(
      useCase.execute(IDS.customer, IDS.address, body),
    ).rejects.toThrow(new NotFoundError('Endereço não encontrado'));
    expect(addressRepository.update).not.toHaveBeenCalled();
  });
});
