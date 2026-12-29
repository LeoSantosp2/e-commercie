import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import { loadCategories } from '@/utils/load-categories';

import { buildCategory } from '../helpers/factories';

vi.mock('@/services/categories');

describe('loadCategories', () => {
  it('should return the categories', async () => {
    const categories = [buildCategory()];
    vi.mocked(listCategories).mockResolvedValue(categories);

    await expect(loadCategories()).resolves.toEqual(categories);
  });

  it('should be null when the API fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(listCategories).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(loadCategories()).resolves.toBeNull();
  });
});
