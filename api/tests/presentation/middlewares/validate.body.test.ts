import { z } from 'zod';

import { BadRequestError } from '@/domain/errors/app.error';
import { validateBody } from '@/presentation/middlewares/validate.body';

import { makeNext, makeRequest, makeResponse } from '../../helpers/express';

const schema = z.object({ name: z.string().trim().min(1) });

describe('validateBody', () => {
  it('should replace the body with the parsed data and call next', () => {
    const req = makeRequest({ body: { name: '  Maria  ', extra: true } });
    const next = makeNext();

    validateBody(schema)(req, makeResponse(), next);

    expect(req.body).toEqual({ name: 'Maria' });
    expect(next).toHaveBeenCalledWith();
  });

  it('should throw BadRequestError with the issues when invalid', () => {
    const req = makeRequest({ body: { name: '' } });
    const next = makeNext();

    let error: unknown;

    try {
      validateBody(schema)(req, makeResponse(), next);
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(BadRequestError);
    expect(error).toMatchObject({
      message: 'Erro de validação',
      details: [expect.objectContaining({ path: ['name'] })],
    });
    expect(next).not.toHaveBeenCalled();
  });
});
