// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { logFailure } from '@/utils/log-failure';

describe('logFailure', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('should record only the status and the message of an API failure', () => {
    logFailure(
      'Falha ao entrar',
      new ApiError(502, 'Erro inesperado', {
        cause: new SyntaxError('Unexpected token in "token-secreto"'),
        details: { refreshToken: 'token-secreto' },
      }),
    );

    // Um argumento a mais, como o próprio erro, também faria este teste falhar
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      'Falha ao entrar: 502 Erro inesperado',
    );
  });

  it.each([new Error('token-secreto'), 'token-secreto', undefined])(
    'should not quote an unknown error: %s',
    (error) => {
      logFailure('Falha ao entrar', error);

      expect(console.error).toHaveBeenCalledExactlyOnceWith(
        'Falha ao entrar: erro inesperado',
      );
    },
  );
});
