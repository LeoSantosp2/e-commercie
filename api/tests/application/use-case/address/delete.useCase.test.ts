import { DeleteUseCase } from '@/application/use-case/address/delete.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeAddress } from '../../../helpers/fixtures';
import { makeAddressRepository } from '../../../helpers/mocks';

describe('address DeleteUseCase', () => {
  const setup = () => {
    const addressRepository = makeAddressRepository();
    const useCase = new DeleteUseCase(addressRepository);

    return { useCase, addressRepository };
  };

  it('should delete an address that belongs to the customer', async () => {
    const { useCase, addressRepository } = setup();
    addressRepository.listOne.mockResolvedValue(makeAddress());

    await useCase.execute(IDS.customer, IDS.address);

    expect(addressRepository.listOne).toHaveBeenCalledWith(
      IDS.customer,
      IDS.address,
    );
    expect(addressRepository.delete).toHaveBeenCalledWith(IDS.address);
  });

  it('should throw NotFoundError when the address is not found', async () => {
    const { useCase, addressRepository } = setup();
    addressRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.customer, IDS.address)).rejects.toThrow(
      new NotFoundError('Endereço não encontrado'),
    );
    expect(addressRepository.delete).not.toHaveBeenCalled();
  });
});
