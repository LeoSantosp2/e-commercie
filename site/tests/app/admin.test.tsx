import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminError from '@/app/admin/error';
import AdminLayout, { metadata as layoutMetadata } from '@/app/admin/layout';
import AdminLoginPage, {
  metadata as loginMetadata,
} from '@/app/admin/login/page';
import AdminProductsPage, {
  metadata as productsMetadata,
} from '@/app/admin/produtos/page';
import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import { findEmployee } from '@/services/employees';

import { buildAccessToken } from '../helpers/access-token';
import { buildCategory, buildEmployee, uuid } from '../helpers/factories';
import { openSession, resetSessions } from '../helpers/session';

const router = vi.hoisted(() => ({ refresh: vi.fn() }));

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

describe('AdminProductsPage', () => {
  it('should open for an employee, with the logout button', async () => {
    openUserSession();
    vi.mocked(findEmployee).mockResolvedValue(buildEmployee());

    vi.mocked(listCategories).mockResolvedValue([buildCategory()]);

    // O Vitest não renderiza o contêiner assíncrono: a página o devolve pronto
    const { type: Container } = await AdminProductsPage();
    render(await Container());

    expect(productsMetadata.title).toBe('Produtos');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Novo produto' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sair' })).toBeEnabled();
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
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
