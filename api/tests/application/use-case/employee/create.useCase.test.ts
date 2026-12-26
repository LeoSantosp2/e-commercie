import { CreateUseCase } from '@/application/use-case/employee/create.useCase';
import { ConflictError } from '@/domain/errors/app.error';

import {
  makeEmployeeRepository,
  makePasswordHasher,
} from '../../../helpers/mocks';

const body = {
  name: 'João Souza',
  email: 'joao@empresa.com',
  password: 'secret123',
};

describe('employee CreateUseCase', () => {
  const setup = () => {
    const employeeRepository = makeEmployeeRepository();
    const passwordHasher = makePasswordHasher();
    const useCase = new CreateUseCase(employeeRepository, passwordHasher);

    return { useCase, employeeRepository, passwordHasher };
  };

  it('should create the employee with the hashed password', async () => {
    const { useCase, employeeRepository, passwordHasher } = setup();
    employeeRepository.existsByEmail.mockResolvedValue(false);
    passwordHasher.hash.mockResolvedValue('hashed-password');

    await useCase.execute(body);

    expect(employeeRepository.existsByEmail).toHaveBeenCalledWith(body.email);
    expect(passwordHasher.hash).toHaveBeenCalledWith(body.password);
    expect(employeeRepository.create).toHaveBeenCalledWith({
      name: body.name,
      email: body.email,
      passwordHash: 'hashed-password',
    });
  });

  it('should throw ConflictError when the e-mail is taken', async () => {
    const { useCase, employeeRepository, passwordHasher } = setup();
    employeeRepository.existsByEmail.mockResolvedValue(true);

    await expect(useCase.execute(body)).rejects.toThrow(
      new ConflictError('E-mail já cadastrado'),
    );
    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(employeeRepository.create).not.toHaveBeenCalled();
  });
});
