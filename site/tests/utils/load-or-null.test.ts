import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { loadOrNull } from '@/utils/load-or-null';

describe('loadOrNull', () => {
  it('should resolve to the result of the request', async () => {
    const result = await loadOrNull(Promise.resolve([1]), 'Falha');

    expect(result).toEqual([1]);
  });

  it('should log an API failure without its cause and resolve to null', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    // A causa pode citar um trecho da resposta, com dados pessoais
    const error = new ApiError(502, 'Resposta inválida', {
      cause: new SyntaxError('Unexpected token in "joao@empresa.com"'),
    });

    const result = await loadOrNull(Promise.reject(error), 'Falha');

    expect(result).toBeNull();
    expect(log).toHaveBeenCalledExactlyOnceWith('Falha: 502 Resposta inválida');
  });

  it('should rethrow errors that did not come from the API', async () => {
    const error = new Error('bug');

    await expect(loadOrNull(Promise.reject(error), 'Falha')).rejects.toBe(
      error,
    );
  });
});
