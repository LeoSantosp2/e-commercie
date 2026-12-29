import 'server-only';

import { ApiError } from '@/services/api';

/**
 * Registra uma falha sem o erro inteiro, cuja causa pode citar um trecho da
 * resposta da API, com tokens ou dados pessoais.
 */
export function logFailure(failure: string, error: unknown) {
  const reason =
    error instanceof ApiError
      ? `${error.status} ${error.message}`
      : 'erro inesperado';

  console.error(`${failure}: ${reason}`);
}
