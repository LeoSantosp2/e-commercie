import { UnauthorizedError } from '@/domain/errors/app.error';
import { ensureAuthenticated } from '@/presentation/middlewares/ensure.authenticated';

import { makeNext, makeRequest, makeResponse } from '../../helpers/express';
import { makeAccessTokenProvider } from '../../helpers/mocks';

describe('ensureAuthenticated', () => {
  const setup = (authorization?: string) => {
    const accessTokenProvider = makeAccessTokenProvider();
    const middleware = ensureAuthenticated(accessTokenProvider);
    const req = makeRequest({
      headers: authorization === undefined ? {} : { authorization },
    });
    const next = makeNext();

    return { accessTokenProvider, middleware, req, next };
  };

  it('should set req.user from a valid Bearer token', () => {
    const { accessTokenProvider, middleware, req, next } =
      setup('Bearer valid-token');
    accessTokenProvider.verify.mockReturnValue({ sub: 'user-id' });

    middleware(req, makeResponse(), next);

    expect(accessTokenProvider.verify).toHaveBeenCalledWith('valid-token');
    expect(req.user).toEqual({ id: 'user-id' });
    expect(next).toHaveBeenCalledWith();
  });

  it.each([
    ['is missing', undefined],
    ['has no token', 'Bearer'],
    ['uses another scheme', 'Basic dXNlcjpwYXNz'],
    ['is empty', ''],
  ])('should throw UnauthorizedError when the header %s', (_label, header) => {
    const { accessTokenProvider, middleware, req, next } = setup(header);

    expect(() => middleware(req, makeResponse(), next)).toThrow(
      new UnauthorizedError('Token de acesso não informado'),
    );
    expect(accessTokenProvider.verify).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('should throw UnauthorizedError when the token is invalid', () => {
    const { accessTokenProvider, middleware, req, next } =
      setup('Bearer bad-token');
    accessTokenProvider.verify.mockImplementation(() => {
      throw new Error('jwt malformed');
    });

    expect(() => middleware(req, makeResponse(), next)).toThrow(
      new UnauthorizedError('Token de acesso inválido ou expirado'),
    );
    expect(req.user).toBeUndefined();
    expect(next).not.toHaveBeenCalled();
  });
});
