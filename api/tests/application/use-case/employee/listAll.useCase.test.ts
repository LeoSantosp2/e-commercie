import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';

import { makeEmployee } from '../../../helpers/fixtures';
import { makeEmployeeRepository } from '../../../helpers/mocks';

describe('employee ListAllUseCase', () => {
  it('should return every employee', async () => {
    const employeeRepository = makeEmployeeRepository();
    const employees = [makeEmployee()];
    employeeRepository.listAll.mockResolvedValue(employees);

    const result = await new ListAllUseCase(employeeRepository).execute();

    expect(result).toBe(employees);
  });
});
