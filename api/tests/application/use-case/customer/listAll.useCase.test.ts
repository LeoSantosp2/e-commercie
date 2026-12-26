import { ListAllUseCase } from '@/application/use-case/customer/listAll.useCase';

import { makeCustomer } from '../../../helpers/fixtures';
import { makeCustomerRepository } from '../../../helpers/mocks';

describe('customer ListAllUseCase', () => {
  it('should return every customer', async () => {
    const customerRepository = makeCustomerRepository();
    const customers = [makeCustomer()];
    customerRepository.listAll.mockResolvedValue(customers);

    const result = await new ListAllUseCase(customerRepository).execute();

    expect(result).toBe(customers);
  });
});
