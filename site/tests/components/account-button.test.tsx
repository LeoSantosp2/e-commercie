import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CartLink } from '@/components/cart-link';
import { logoutCustomer } from '@/components/header/actions';
import { LogoutButton } from '@/components/header/logout-button';
import { hasSession } from '@/utils/session';

import { getStoredCart, storeCart } from '../helpers/cart';
import { createDeferred } from '../helpers/deferred';
import { uuid } from '../helpers/factories';

vi.mock('@/components/header/actions');
vi.mock('@/utils/session');

const getButton = () => screen.getByRole('button', { name: 'Sair' });

// Componente assíncrono: a função é chamada e o resultado dela, renderizado
describe('AccountButton', () => {
  async function renderAccountButton() {
    // O setup dos testes substitui este componente
    const { AccountButton } = await vi.importActual<
      typeof import('@/components/header/account-button')
    >('@/components/header/account-button');

    return render(await AccountButton());
  }

  it('should offer only the login to visitors', async () => {
    vi.mocked(hasSession).mockResolvedValue(false);

    await renderAccountButton();

    // O cadastro fica a um clique, na página de login
    expect(screen.getByRole('link')).toHaveAccessibleName('Entrar');
    expect(screen.getByRole('link')).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  // O menu em si está em account-menu.test.tsx
  it('should offer logout in the account menu, instead of login, to logged-in users', async () => {
    vi.mocked(hasSession).mockResolvedValue(true);
    vi.mocked(logoutCustomer).mockResolvedValue();

    await renderAccountButton();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Minha conta' }));
    expect(
      screen.queryByRole('link', { name: 'Entrar' }),
    ).not.toBeInTheDocument();
    await userEvent.click(getButton());

    expect(logoutCustomer).toHaveBeenCalledTimes(1);
  });
});

describe('LogoutButton', () => {
  it('should be disabled while the session is being ended', async () => {
    const { promise, resolve } = createDeferred<void>();
    vi.mocked(logoutCustomer).mockReturnValue(promise);
    render(<LogoutButton className="" />);

    await userEvent.dblClick(getButton());

    expect(getButton()).toBeDisabled();
    expect(logoutCustomer).toHaveBeenCalledTimes(1);

    await act(async () => resolve());
    expect(getButton()).toBeEnabled();
  });

  it('should stay available for a retry when the action fails', async () => {
    vi.mocked(logoutCustomer).mockRejectedValueOnce(new Error('offline'));
    vi.mocked(logoutCustomer).mockResolvedValueOnce();
    render(<LogoutButton className="" />);

    await userEvent.click(getButton());
    expect(getButton()).toBeEnabled();

    await userEvent.click(getButton());
    expect(logoutCustomer).toHaveBeenCalledTimes(2);
  });

  it('should run the given action instead of the default one', async () => {
    const action = vi.fn(async () => {});
    render(<LogoutButton className="" action={action} />);

    await userEvent.click(getButton());

    expect(action).toHaveBeenCalledTimes(1);
    expect(logoutCustomer).not.toHaveBeenCalled();
  });

  it('should keep the cart of the browser', async () => {
    const cart = [{ productId: uuid(1), size: 'M', quantity: 2 }];
    vi.mocked(logoutCustomer).mockResolvedValue();
    storeCart(cart);
    render(
      <>
        <CartLink />
        <LogoutButton className="" />
      </>,
    );

    await userEvent.click(getButton());

    expect(logoutCustomer).toHaveBeenCalledTimes(1);
    expect(getStoredCart()).toEqual(cart);
    expect(
      screen.getByRole('link', { name: 'Carrinho, 2 peças' }),
    ).toBeInTheDocument();
  });
});
