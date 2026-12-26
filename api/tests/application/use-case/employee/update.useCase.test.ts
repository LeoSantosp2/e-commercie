import { UpdateUseCase } from '@/application/use-case/employee/update.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeEmployee } from '../../../helpers/fixtures';
import { makeEmployeeRepository } from '../../../helpers/mocks';

const body = { name: 'João Pereira' };

describe('employee UpdateUseCase', () => {
  const setup = () => {
    const employeeRepository = makeEmployeeRepository();
    const useCase = new UpdateUseCase(employeeRepository);

    return { useCase, employeeRepository };
  };

  it('should update an existing employee', async () => {
    const { useCase, employeeRepository } = setup();
    employeeRepository.listOne.mockResolvedValue(makeEmployee());

    await useCase.execute(IDS.employee, body);

    expect(employeeRepository.update).toHaveBeenCalledWith(IDS.employee, body);
  });

  it('should throw NotFoundError when the employee does not exist', async () => {
    const { useCase, employeeRepository } = setup();
    employeeRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.employee, body)).rejects.toThrow(
      new NotFoundError('Funcionário não encontrado'),
    );
    expect(employeeRepository.update).not.toHaveBeenCalled();
  });
});
