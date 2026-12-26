import { Request } from 'express';

import { ForbiddenError, UnauthorizedError } from '@/domain/errors/app.error';
import { ensureOwner } from '@/presentation/middlewares/ensure.owner';

import { makeNext, makeRequest, makeResponse } from '../../helpers/express';

const request = (params: Request['params'], userId?: string) =>
  makeRequest({ params, ...(userId && { user: { id: userId } }) });

describe('ensureOwner', () => {
  it('should call next when the id param is the authenticated user', () => {
    const next = makeNext();

    ensureOwner()(request({ id: 'user-id' }, 'user-id'), makeResponse(), next);

    expect(next).toHaveBeenCalledWith();
  });

  it('should compare against a custom param', () => {
    const next = makeNext();

    ensureOwner('customerId')(
      request({ id: 'other', customerId: 'user-id' }, 'user-id'),
      makeResponse(),
      next,
    );

    expect(next).toHaveBeenCalledWith();
  });

  it('should throw UnauthorizedError when there is no authenticated user', () => {
    const next = makeNext();

    expect(() =>
      ensureOwner()(request({ id: 'user-id' }), makeResponse(), next),
    ).toThrow(new UnauthorizedError('Usuário não autenticado'));
    expect(next).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenError when the id belongs to another user', () => {
    const next = makeNext();

    expect(() =>
      ensureOwner()(request({ id: 'other' }, 'user-id'), makeResponse(), next),
    ).toThrow(new ForbiddenError('Acesso negado'));
    expect(next).not.toHaveBeenCalled();
  });
});
