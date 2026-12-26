import env from '@/infrastructure/config/env';
import { NotFoundError } from '@/domain/errors/app.error';
import { ensureNonProduction } from '@/presentation/middlewares/ensure.non.production';

import { makeNext, makeRequest, makeResponse } from '../../helpers/express';

jest.mock('@/infrastructure/config/env', () => ({
  __esModule: true,
  default: { NODE_ENV: 'test' },
}));

const mutableEnv = env as { NODE_ENV: string };

describe('ensureNonProduction', () => {
  it.each(['development', 'test'])('should call next in %s', (nodeEnv) => {
    mutableEnv.NODE_ENV = nodeEnv;
    const next = makeNext();

    ensureNonProduction(makeRequest(), makeResponse(), next);

    expect(next).toHaveBeenCalledWith();
  });

  it('should hide the route in production', () => {
    mutableEnv.NODE_ENV = 'production';
    const next = makeNext();

    expect(() =>
      ensureNonProduction(makeRequest(), makeResponse(), next),
    ).toThrow(new NotFoundError('Rota não encontrada'));
    expect(next).not.toHaveBeenCalled();
  });
});
