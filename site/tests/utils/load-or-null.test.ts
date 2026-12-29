import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { loadOrNull } from '@/utils/load-or-null';

describe('loadOrNull', () => {
  it('should resolve to the result of the request', async () => {
    const result = await loadOrNull(Promise.resolve([1]), 'Falha');

    expect(result).toEqual([1]);
  });

  it('should log an API failure and resolve to null', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new ApiError(503, 'Fora do ar');

    const result = await loadOrNull(Promise.reject(error), 'Falha');

    expect(result).toBeNull();
    expect(log).toHaveBeenCalledWith('Falha:', error);
  });

  it('should rethrow errors that did not come from the API', async () => {
    const error = new Error('bug');

    await expect(loadOrNull(Promise.reject(error), 'Falha')).rejects.toBe(
      error,
    );
  });
});
