import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { metadata } from '@/app/admin/categorias/page';
import { AdminCategoriesContainer } from '@/containers/admin-categories';
import { getCategories } from '@/containers/admin-categories/get-categories';
import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import { countProducts } from '@/services/products';

import { buildCategory, uuid } from '../../helpers/factories';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/admin/categorias',
}));
vi.mock('@/components/admin-header/actions');
vi.mock('@/containers/admin-categories/actions');
vi.mock('@/services/categories');
vi.mock('@/services/products');

const PANTS = buildCategory({ id: uuid(901), name: 'Calças' });
const SHIRTS = buildCategory({ id: uuid(902), name: 'Camisetas' });

beforeEach(() => {
  vi.mocked(listCategories).mockResolvedValue([PANTS, SHIRTS]);
});

describe('getCategories', () => {
  it('should count the products of each category', async () => {
    vi.mocked(countProducts).mockImplementation(async (id) =>
      id === PANTS.id ? 7 : 0,
    );

    await expect(getCategories()).resolves.toEqual([
      { ...PANTS, productCount: 7 },
      { ...SHIRTS, productCount: 0 },
    ]);
  });

  it('should not turn a failed count into zero, nor lose the list', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(countProducts).mockImplementation(async (id) => {
      if (id === PANTS.id) throw new ApiError(500, 'Falha');
      return 2;
    });

    await expect(getCategories()).resolves.toEqual([
      { ...PANTS, productCount: null },
      { ...SHIRTS, productCount: 2 },
    ]);
  });

  it('should reject when the list fails', async () => {
    vi.mocked(listCategories).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(getCategories()).rejects.toMatchObject({ status: 503 });
  });
});

describe('AdminCategoriesContainer', () => {
  it('should show the categories under the menu of the admin', async () => {
    vi.mocked(countProducts).mockResolvedValue(1);

    render(await AdminCategoriesContainer());

    expect(metadata.title).toBe('Categorias');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Categorias' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Calças' })).toBeInTheDocument();
    expect(screen.getAllByText('1 produto')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Categorias' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('should leave a failure to the error page of the admin', async () => {
    vi.mocked(listCategories).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(AdminCategoriesContainer()).rejects.toMatchObject({
      status: 503,
    });
  });
});
