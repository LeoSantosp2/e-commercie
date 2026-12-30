import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminProductsContainer } from '@/containers/admin-products';
import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';

import { buildCategory, uuid } from '../../helpers/factories';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/admin/produtos',
  useRouter: () => ({}),
}));
vi.mock('@/components/admin-header/actions');
vi.mock('@/containers/admin-products/actions');
vi.mock('@/services/categories');

const getMain = () => within(screen.getByRole('main'));
const renderContainer = async () =>
  render(await AdminProductsContainer({ children: <p>Lista</p> }));

/** Na ordem de leitura, que é também a da tela. */
function expectListBelow(element: HTMLElement) {
  expect(element.compareDocumentPosition(getMain().getByText('Lista'))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
}

beforeEach(() => {
  vi.mocked(listCategories).mockResolvedValue([
    buildCategory({ id: uuid(901), name: 'Calças' }),
    buildCategory({ id: uuid(902), name: 'Camisetas' }),
  ]);
});

describe('AdminProductsContainer', () => {
  it('should offer the categories of the API under the menu', async () => {
    await renderContainer();

    expect(
      getMain().getByRole('heading', { level: 1, name: 'Novo produto' }),
    ).toBeInTheDocument();
    const options = getMain().getAllByRole<HTMLOptionElement>('option');
    expect(options.map(({ value, text }) => [value, text])).toEqual([
      ['', 'Escolha uma categoria'],
      [uuid(901), 'Calças'],
      [uuid(902), 'Camisetas'],
    ]);
    expect(screen.getByRole('link', { name: 'Produtos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('should show the list below the form', async () => {
    await renderContainer();

    expectListBelow(getMain().getByRole('form', { name: 'Novo produto' }));
  });

  it('should ask for a category first when there are none', async () => {
    vi.mocked(listCategories).mockResolvedValue([]);

    await renderContainer();

    expect(
      getMain().getByRole('heading', { level: 1, name: 'Novo produto' }),
    ).toBeInTheDocument();
    expect(getMain().getByText(/Ainda não há categorias/)).toBeInTheDocument();
    const link = getMain().getByRole('link', { name: 'Cadastrar categoria' });
    expect(link).toHaveAttribute('href', '/admin/categorias');
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expectListBelow(link);
  });

  it('should leave a failure to the error page of the admin', async () => {
    vi.mocked(listCategories).mockRejectedValue(new ApiError(503, 'Falha'));

    await expect(renderContainer()).rejects.toMatchObject({ status: 503 });
  });
});
