import { DeleteUseCase } from '@/application/use-case/employee/delete.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeEmployee } from '../../../helpers/fixtures';
import { makeEmployeeRepository } from '../../../helpers/mocks';

describe('employee DeleteUseCase', () => {
  const setup = () => {
    const employeeRepository = makeEmployeeRepository();
    const useCase = new DeleteUseCase(employeeRepository);

    return { useCase, employeeRepository };
  };

  it('should delete an existing employee', async () => {
    const { useCase, employeeRepository } = setup();
    employeeRepository.listOne.mockResolvedValue(makeEmployee());

    await useCase.execute(IDS.employee);

    expect(employeeRepository.delete).toHaveBeenCalledWith(IDS.employee);
  });

  it('should throw NotFoundError when the employee does not exist', async () => {
    const { useCase, employeeRepository } = setup();
    employeeRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.employee)).rejects.toThrow(
      new NotFoundError('Funcionário não encontrado'),
    );
    expect(employeeRepository.delete).not.toHaveBeenCalled();
  });
});
