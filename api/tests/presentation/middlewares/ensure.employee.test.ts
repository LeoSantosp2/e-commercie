import { ForbiddenError, UnauthorizedError } from '@/domain/errors/app.error';
import { ensureEmployee } from '@/presentation/middlewares/ensure.employee';

import { makeNext, makeRequest, makeResponse } from '../../helpers/express';
import { makeEmployeeRepository } from '../../helpers/mocks';

describe('ensureEmployee', () => {
  const setup = () => {
    const employeeRepository = makeEmployeeRepository();
    const middleware = ensureEmployee(employeeRepository);
    const next = makeNext();

    return { employeeRepository, middleware, next };
  };

  it('should call next when the user is an employee', async () => {
    const { employeeRepository, middleware, next } = setup();
    employeeRepository.existsById.mockResolvedValue(true);

    await middleware(
      makeRequest({ user: { id: 'user-id' } }),
      makeResponse(),
      next,
    );

    expect(employeeRepository.existsById).toHaveBeenCalledWith('user-id');
    expect(next).toHaveBeenCalledWith();
  });

  it('should throw UnauthorizedError when there is no authenticated user', async () => {
    const { employeeRepository, middleware, next } = setup();

    await expect(
      middleware(makeRequest(), makeResponse(), next),
    ).rejects.toThrow(new UnauthorizedError('Usuário não autenticado'));
    expect(employeeRepository.existsById).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenError when the user is not an employee', async () => {
    const { employeeRepository, middleware, next } = setup();
    employeeRepository.existsById.mockResolvedValue(false);

    await expect(
      middleware(
        makeRequest({ user: { id: 'user-id' } }),
        makeResponse(),
        next,
      ),
    ).rejects.toThrow(
      new ForbiddenError('Acesso permitido somente para funcionários'),
    );
    expect(next).not.toHaveBeenCalled();
  });
});
