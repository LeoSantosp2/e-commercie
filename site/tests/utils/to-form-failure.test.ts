// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { EMAIL_FIELD } from '@/utils/form-fields';
import { toFormFailure } from '@/utils/to-form-failure';

const convert = (error: unknown) =>
  toFormFailure(error, [EMAIL_FIELD], 'Falha ao salvar');

describe('toFormFailure', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('should mark the fields that the API rejected, with our message', () => {
    const error = new ApiError(400, 'Erro de validação', {
      details: [
        { code: 'invalid_format', path: ['email'], message: 'Invalid email' },
        { code: 'too_small', path: ['cpf'], message: 'Invalid cpf' },
      ],
    });

    expect(convert(error)).toEqual({
      status: 'invalid',
      errors: { email: EMAIL_FIELD.error },
    });
  });

  it.each([
    { details: undefined },
    { details: 'texto' },
    { details: [null, {}, { path: [] }, { path: ['cpf'] }] },
  ])('should use the API message when details is $details', ({ details }) => {
    expect(
      convert(new ApiError(400, 'Erro de validação', { details })),
    ).toEqual({ status: 'failed', message: 'Erro de validação' });
  });

  it.each([401, 403, 404, 429])(
    'should report the status %i without logging it',
    (status) => {
      expect(convert(new ApiError(status, 'Mensagem'))).toEqual({
        status: 'failed',
        message: 'Mensagem',
      });
      expect(console.error).not.toHaveBeenCalled();
    },
  );

  it.each([500, 503])('should report and log the status %i', (status) => {
    const error = new ApiError(status, 'Fora do ar');

    expect(convert(error)).toEqual({ status: 'failed', message: 'Fora do ar' });
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      `Falha ao salvar: ${status} Fora do ar`,
    );
  });

  it('should rethrow errors that did not come from the API', () => {
    const error = new Error('bug');

    expect(() => convert(error)).toThrow(error);
  });
});
