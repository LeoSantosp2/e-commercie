import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminError from '@/app/admin/error';
import AdminLayout, { metadata as layoutMetadata } from '@/app/admin/layout';
import AdminLoginPage, {
  metadata as loginMetadata,
} from '@/app/admin/login/page';
import AdminProductsError from '@/app/admin/produtos/error';
import AdminProductsLayout from '@/app/admin/produtos/layout';
import AdminProductsPage, {
  metadata as productsMetadata,
} from '@/app/admin/produtos/page';
import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import { findEmployee } from '@/services/employees';
import { getProductsPage } from '@/utils/products-page';

import { buildAccessToken } from '../helpers/access-token';
import { buildCategory, buildEmployee, uuid } from '../helpers/factories';
import { openSession, resetSessions } from '../helpers/session';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));

vi.mock('next/headers', async () => {
  const helpers = await import('../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('next/navigation', async (importOriginal) => ({
  // O redirect original já lança o erro, como em produção
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));
vi.mock('@/services/categories');
vi.mock('@/services/employees');
vi.mock('@/components/admin-header/actions');
vi.mock('@/containers/admin-products/actions');
// Assíncronos, não renderizam aqui: estão em product-table.test.tsx
vi.mock('@/containers/admin-products/product-table', () => ({
  ProductSummary: () => null,
  ProductTable: () => 'Tabela',
}));
vi.mock('@/utils/products-page');

// O acesso a cada página está em admin-access.test.ts
beforeEach(() => {
  resetSessions();
});

const openUserSession = () =>
  openSession('refresh-1', buildAccessToken({ sub: uuid(500) }));

describe('AdminLayout', () => {
  it('should show the page and stay out of search engines', () => {
    render(<AdminLayout>Conteúdo</AdminLayout>);

    expect(screen.getByText('Conteúdo')).toBeInTheDocument();
    expect(layoutMetadata.robots).toEqual({ index: false, follow: false });
  });
});

describe('AdminLoginPage', () => {
  async function expectForm() {
    render(await AdminLoginPage());

    expect(
      screen.getByRole('heading', { level: 1, name: 'Área do funcionário' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toBeInTheDocument();
  }

  it('should show the form to a visitor', async () => {
    expect(loginMetadata.title).toBe('Área do funcionário');
    await expectForm();
  });

  it('should show the form to a customer', async () => {
    openUserSession();
    vi.mocked(findEmployee).mockResolvedValue(null);

    await expectForm();
  });

  it('should show the form when the API is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    openUserSession();
    vi.mocked(findEmployee).mockRejectedValue(new ApiError(503, 'Falha'));

    await expectForm();
  });
});

describe('/admin/produtos', () => {
  beforeEach(() => {
    openUserSession();
    vi.mocked(findEmployee).mockResolvedValue(buildEmployee());
    vi.mocked(listCategories).mockResolvedValue([buildCategory()]);
    vi.mocked(getProductsPage).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });

  it('should have only the list on the page, with the search of the URL', async () => {
    render(
      await AdminProductsPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({ q: 'azul' }),
      }),
    );

    expect(productsMetadata.title).toBe('Produtos');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Produtos' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toHaveValue('azul');
    expect(screen.getByText('Tabela')).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('should have the form, the logout button and the page on the layout', async () => {
    // O Vitest não renderiza o contêiner assíncrono, que o layout devolve
    const { type: Container, props } = await AdminProductsLayout({
      children: 'Página',
    });
    render(await Container(props));

    expect(
      screen.getByRole('form', { name: 'Novo produto' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sair' })).toBeEnabled();
    expect(screen.getByText('Página')).toBeInTheDocument();
  });
});

describe('AdminProductsError', () => {
  it('should show the notice in place of the list, and retry only it', async () => {
    const reset = vi.fn();
    render(<AdminProductsError reset={reset} />);

    const list = within(screen.getByRole('region', { name: 'Produtos' }));
    expect(
      list.getByText(
        'Não foi possível carregar os produtos agora. Tente novamente em instantes.',
      ),
    ).toBeInTheDocument();
    // O layout continua na tela: aqui, ele apareceria duas vezes
    expect(screen.queryByRole('main')).not.toBeInTheDocument();

    await userEvent.click(
      list.getByRole('button', { name: 'Tentar novamente' }),
    );

    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
    // Buscaria também o layout, e o que foi digitado poderia se perder
    expect(router.refresh).not.toHaveBeenCalled();
  });
});

describe('AdminError', () => {
  it('should fetch the page again and leave the error on a retry', async () => {
    const reset = vi.fn();
    render(<AdminError reset={reset} />);
    expect(screen.getByRole('main')).toHaveTextContent(
      'Não foi possível abrir esta página agora. Tente novamente em instantes.',
    );
    expect(screen.getByRole('button', { name: 'Sair' })).toBeEnabled();

    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar novamente' }),
    );

    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
