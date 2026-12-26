import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
} from '@/domain/errors/app.error';

describe('AppError', () => {
  it('should store status code, message and details', () => {
    const details = { field: 'name' };
    const error = new AppError(418, 'Teapot', details);

    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(418);
    expect(error.message).toBe('Teapot');
    expect(error.details).toBe(details);
    expect(error.isOperational).toBe(true);
  });

  it('should leave details undefined when not given', () => {
    const error = new AppError(500, 'Erro');

    expect(error.details).toBeUndefined();
  });

  it.each([
    [BadRequestError, 400],
    [UnauthorizedError, 401],
    [ForbiddenError, 403],
    [NotFoundError, 404],
    [ConflictError, 409],
    [TooManyRequestsError, 429],
  ])('%p should use status code %i', (ErrorClass, statusCode) => {
    const details = ['detail'];
    const error = new ErrorClass('Mensagem', details);

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(statusCode);
    expect(error.message).toBe('Mensagem');
    expect(error.details).toBe(details);
    expect(error.isOperational).toBe(true);
  });
});
