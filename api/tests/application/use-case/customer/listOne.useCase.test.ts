import { ListOneUseCase } from '@/application/use-case/customer/listOne.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCustomer } from '../../../helpers/fixtures';
import { makeCustomerRepository } from '../../../helpers/mocks';

describe('customer ListOneUseCase', () => {
  const setup = () => {
    const customerRepository = makeCustomerRepository();
    const useCase = new ListOneUseCase(customerRepository);

    return { useCase, customerRepository };
  };

  it('should return the customer', async () => {
    const { useCase, customerRepository } = setup();
    const customer = makeCustomer();
    customerRepository.listOne.mockResolvedValue(customer);

    await expect(useCase.execute(IDS.customer)).resolves.toBe(customer);
    expect(customerRepository.listOne).toHaveBeenCalledWith(IDS.customer);
  });

  it('should throw NotFoundError when the customer does not exist', async () => {
    const { useCase, customerRepository } = setup();
    customerRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.customer)).rejects.toThrow(
      new NotFoundError('Cliente não encontrado'),
    );
  });
});
