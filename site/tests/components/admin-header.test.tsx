import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminHeader } from '@/components/admin-header';
import { logoutEmployee } from '@/components/admin-header/actions';
import { logoutCustomer } from '@/components/header/actions';

const navigation = vi.hoisted(() => ({ usePathname: vi.fn() }));

vi.mock('next/navigation', () => navigation);
vi.mock('@/components/admin-header/actions');
vi.mock('@/components/header/actions');

describe('AdminHeader', () => {
  beforeEach(() => {
    navigation.usePathname.mockReturnValue('/admin/produtos');
  });

  it('should offer the store, the theme and nothing of the customer', () => {
    render(<AdminHeader />);

    const links = screen
      .getAllByRole('link')
      .map((link) => [
        link.textContent || within(link).getByRole('img').getAttribute('alt'),
        link.getAttribute('href'),
      ]);
    expect(links).toEqual([
      ['PayCommercie, página inicial', '/'],
      ['Produtos', '/admin/produtos'],
      ['Categorias', '/admin/categorias'],
      ['Funcionários', '/admin/funcionarios'],
    ]);
    expect(
      screen.getByRole('button', { name: /mudar para tema/i }),
    ).toBeInTheDocument();
  });

  it.each([
    ['/admin/produtos', ['Produtos']],
    ['/admin/categorias', ['Categorias']],
    ['/admin/funcionarios', ['Funcionários']],
    ['/admin/outra', []],
  ])('should mark the current page in the menu at %s', (pathname, current) => {
    navigation.usePathname.mockReturnValue(pathname);
    render(<AdminHeader />);

    const menu = screen.getByRole('navigation', { name: 'Administração' });
    const marked = within(menu)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(marked.map(({ textContent }) => textContent)).toEqual(current);
  });

  it('should log out with the action of the employee', async () => {
    vi.mocked(logoutEmployee).mockResolvedValue(undefined as never);
    render(<AdminHeader />);

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(logoutEmployee).toHaveBeenCalledTimes(1);
    expect(logoutCustomer).not.toHaveBeenCalled();
  });

  it('should stay available for a retry when the action fails', async () => {
    vi.mocked(logoutEmployee).mockRejectedValue(new Error('offline'));
    render(<AdminHeader />);

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(screen.getByRole('button', { name: 'Sair' })).toBeEnabled();
  });
});
