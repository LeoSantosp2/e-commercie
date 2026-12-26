import { ListAllUseCase } from '@/application/use-case/address/listAll.useCase';

import { IDS, makeAddress } from '../../../helpers/fixtures';
import { makeAddressRepository } from '../../../helpers/mocks';

describe('address ListAllUseCase', () => {
  it('should return the addresses of the customer', async () => {
    const addressRepository = makeAddressRepository();
    const addresses = [makeAddress()];
    addressRepository.listAll.mockResolvedValue(addresses);

    const result = await new ListAllUseCase(addressRepository).execute(
      IDS.customer,
    );

    expect(result).toBe(addresses);
    expect(addressRepository.listAll).toHaveBeenCalledWith(IDS.customer);
  });
});
