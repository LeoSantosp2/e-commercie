import { CreateUseCase } from '@/application/use-case/customer/create.useCase';
import { CustomerData } from '@/domain/entities/customer.entity';
import { ConflictError } from '@/domain/errors/app.error';

import {
  makeCustomerRepository,
  makePasswordHasher,
} from '../../../helpers/mocks';

const body: CustomerData = {
  name: 'Maria Silva',
  email: 'maria@email.com',
  password: 'secret123',
  cpf: '52998224725',
};

describe('customer CreateUseCase', () => {
  const setup = () => {
    const customerRepository = makeCustomerRepository();
    const passwordHasher = makePasswordHasher();
    const useCase = new CreateUseCase(customerRepository, passwordHasher);

    customerRepository.existsByEmail.mockResolvedValue(false);
    customerRepository.existsByCpf.mockResolvedValue(false);
    passwordHasher.hash.mockResolvedValue('hashed-password');

    return { useCase, customerRepository, passwordHasher };
  };

  it('should create the customer with the hashed password', async () => {
    const { useCase, customerRepository, passwordHasher } = setup();

    await useCase.execute(body);

    expect(customerRepository.existsByEmail).toHaveBeenCalledWith(body.email);
    expect(customerRepository.existsByCpf).toHaveBeenCalledWith(body.cpf);
    expect(passwordHasher.hash).toHaveBeenCalledWith(body.password);
    expect(customerRepository.create).toHaveBeenCalledWith({
      name: body.name,
      email: body.email,
      cpf: body.cpf,
      passwordHash: 'hashed-password',
    });
  });

  it('should skip the CPF check when no CPF is given', async () => {
    const { useCase, customerRepository } = setup();
    const withoutCpf = {
      name: body.name,
      email: body.email,
      password: body.password,
    };

    await useCase.execute(withoutCpf);

    expect(customerRepository.existsByCpf).not.toHaveBeenCalled();
    expect(customerRepository.create).toHaveBeenCalledWith({
      name: body.name,
      email: body.email,
      passwordHash: 'hashed-password',
    });
  });

  it('should throw ConflictError when the e-mail is taken', async () => {
    const { useCase, customerRepository, passwordHasher } = setup();
    customerRepository.existsByEmail.mockResolvedValue(true);

    await expect(useCase.execute(body)).rejects.toThrow(
      new ConflictError('E-mail já cadastrado'),
    );
    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(customerRepository.create).not.toHaveBeenCalled();
  });

  it('should throw ConflictError when the CPF is taken', async () => {
    const { useCase, customerRepository } = setup();
    customerRepository.existsByCpf.mockResolvedValue(true);

    await expect(useCase.execute(body)).rejects.toThrow(
      new ConflictError('CPF já cadastrado'),
    );
    expect(customerRepository.create).not.toHaveBeenCalled();
  });
});
