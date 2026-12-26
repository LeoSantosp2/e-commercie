import { ListOneUseCase } from '@/application/use-case/employee/listOne.useCase';
import { NotFoundError } from '@/domain/errors/app.error';

import { IDS, makeEmployee } from '../../../helpers/fixtures';
import { makeEmployeeRepository } from '../../../helpers/mocks';

describe('employee ListOneUseCase', () => {
  const setup = () => {
    const employeeRepository = makeEmployeeRepository();
    const useCase = new ListOneUseCase(employeeRepository);

    return { useCase, employeeRepository };
  };

  it('should return the employee', async () => {
    const { useCase, employeeRepository } = setup();
    const employee = makeEmployee();
    employeeRepository.listOne.mockResolvedValue(employee);

    await expect(useCase.execute(IDS.employee)).resolves.toBe(employee);
    expect(employeeRepository.listOne).toHaveBeenCalledWith(IDS.employee);
  });

  it('should throw NotFoundError when the employee does not exist', async () => {
    const { useCase, employeeRepository } = setup();
    employeeRepository.listOne.mockResolvedValue(null);

    await expect(useCase.execute(IDS.employee)).rejects.toThrow(
      new NotFoundError('Funcionário não encontrado'),
    );
  });
});
