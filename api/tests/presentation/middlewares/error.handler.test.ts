import { MulterError } from 'multer';

import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '@/domain/errors/app.error';
import { errorHandler } from '@/presentation/middlewares/error.handler';

import { makeNext, makeRequest, makeResponse } from '../../helpers/express';

const bodyParserError = (type: string) =>
  Object.assign(new Error('body parser'), { type });

const handle = (error: Error) => {
  const res = makeResponse();

  errorHandler(error, makeRequest(), res, makeNext());

  return res;
};

describe('errorHandler', () => {
  it.each([
    [new BadRequestError('Erro de validação', [{ path: ['name'] }]), 400],
    [new NotFoundError('Produto não encontrado'), 404],
    [new ConflictError('E-mail já cadastrado'), 409],
  ])('should answer %p with status %i', (error, statusCode) => {
    const res = handle(error);

    expect(res.status).toHaveBeenCalledWith(statusCode);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: error.message,
      details: error.details,
    });
  });

  it('should answer malformed JSON with 400', () => {
    const res = handle(bodyParserError('entity.parse.failed'));

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'JSON malformatado',
    });
  });

  it('should answer an oversized body with 413', () => {
    const res = handle(bodyParserError('entity.too.large'));

    expect(res.status).toHaveBeenCalledWith(413);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Corpo da requisição excede o limite de 2MB',
    });
  });

  it('should answer upload errors with 400 and the multer details', () => {
    const res = handle(new MulterError('LIMIT_FILE_SIZE', 'images'));

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Erro no upload do arquivo',
      details: { code: 'LIMIT_FILE_SIZE', field: 'images' },
    });
  });

  it.each([
    ['an unexpected error', new Error('boom')],
    ['another body parser error', bodyParserError('encoding.unsupported')],
  ])('should log %s and answer 500 without leaking it', (_label, error) => {
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    const res = handle(error);

    expect(consoleError).toHaveBeenCalledWith(error);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Erro interno do servidor',
    });
  });
});
