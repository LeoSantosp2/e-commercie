import { ForbiddenError, UnauthorizedError } from '@/domain/errors/app.error';
import { ensureCustomer } from '@/presentation/middlewares/ensure.customer';

import { makeNext, makeRequest, makeResponse } from '../../helpers/express';
import { makeCustomerRepository } from '../../helpers/mocks';

describe('ensureCustomer', () => {
  const setup = () => {
    const customerRepository = makeCustomerRepository();
    const middleware = ensureCustomer(customerRepository);
    const next = makeNext();

    return { customerRepository, middleware, next };
  };

  it('should call next when the user is a customer', async () => {
    const { customerRepository, middleware, next } = setup();
    customerRepository.existsById.mockResolvedValue(true);

    await middleware(
      makeRequest({ user: { id: 'user-id' } }),
      makeResponse(),
      next,
    );

    expect(customerRepository.existsById).toHaveBeenCalledWith('user-id');
    expect(next).toHaveBeenCalledWith();
  });

  it('should throw UnauthorizedError when there is no authenticated user', async () => {
    const { customerRepository, middleware, next } = setup();

    await expect(
      middleware(makeRequest(), makeResponse(), next),
    ).rejects.toThrow(new UnauthorizedError('Usuário não autenticado'));
    expect(customerRepository.existsById).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenError when the user is not a customer', async () => {
    const { customerRepository, middleware, next } = setup();
    customerRepository.existsById.mockResolvedValue(false);

    await expect(
      middleware(
        makeRequest({ user: { id: 'user-id' } }),
        makeResponse(),
        next,
      ),
    ).rejects.toThrow(
      new ForbiddenError('Acesso permitido somente para clientes'),
    );
    expect(next).not.toHaveBeenCalled();
  });
});
