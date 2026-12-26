import { DeleteUseCase } from '@/application/use-case/customer/delete.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCustomer } from '../../../helpers/fixtures';
import { makeCustomerRepository } from '../../../helpers/mocks';

describe('customer DeleteUseCase', () => {
  const setup = () => {
    const customerRepository = makeCustomerRepository();
    const useCase = new DeleteUseCase(customerRepository);

    return { useCase, customerRepository };
  };

  it('should delete an existing customer', async () => {
    const { useCase, customerRepository } = setup();
    customerRepository.listOne.mockResolvedValue(makeCustomer());

    await useCase.execute(IDS.customer);

    expect(customerRepository.delete).toHaveBeenCalledWith(IDS.customer);
  });

  it('should throw NotFoundError when the customer does not exist', async () => {
    const { useCase, customerRepository } = setup();
    customerRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.customer)).rejects.toThrow(
      new NotFoundError('Cliente não encontrado'),
    );
    expect(customerRepository.delete).not.toHaveBeenCalled();
  });
});
