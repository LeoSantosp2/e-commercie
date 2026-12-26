import { UpdateUseCase } from '@/application/use-case/customer/update.useCase';
import { UpdateCustomerData } from '@/domain/entities/customer.entity';
import { ConflictError, NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeCustomer } from '../../../helpers/fixtures';
import { makeCustomerRepository } from '../../../helpers/mocks';

const body: UpdateCustomerData = {
  name: 'Maria Souza',
  cpf: '52998224725',
  phoneNumber: '11912345678',
};

describe('customer UpdateUseCase', () => {
  const setup = () => {
    const customerRepository = makeCustomerRepository();
    const useCase = new UpdateUseCase(customerRepository);

    customerRepository.listOne.mockResolvedValue(makeCustomer());
    customerRepository.existsByCpf.mockResolvedValue(false);

    return { useCase, customerRepository };
  };

  it('should update the customer, ignoring itself in the CPF check', async () => {
    const { useCase, customerRepository } = setup();

    await useCase.execute(IDS.customer, body);

    expect(customerRepository.existsByCpf).toHaveBeenCalledWith(
      body.cpf,
      IDS.customer,
    );
    expect(customerRepository.update).toHaveBeenCalledWith(IDS.customer, body);
  });

  it('should skip the CPF check when no CPF is given', async () => {
    const { useCase, customerRepository } = setup();
    const withoutCpf = { name: 'Maria Souza' };

    await useCase.execute(IDS.customer, withoutCpf);

    expect(customerRepository.existsByCpf).not.toHaveBeenCalled();
    expect(customerRepository.update).toHaveBeenCalledWith(
      IDS.customer,
      withoutCpf,
    );
  });

  it('should throw NotFoundError when the customer does not exist', async () => {
    const { useCase, customerRepository } = setup();
    customerRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.customer, body)).rejects.toThrow(
      new NotFoundError('Cliente não encontrado'),
    );
    expect(customerRepository.update).not.toHaveBeenCalled();
  });

  it('should throw ConflictError when the CPF belongs to another customer', async () => {
    const { useCase, customerRepository } = setup();
    customerRepository.existsByCpf.mockResolvedValue(true);

    await expect(useCase.execute(IDS.customer, body)).rejects.toThrow(
      new ConflictError('CPF já cadastrado'),
    );
    expect(customerRepository.update).not.toHaveBeenCalled();
  });
});
