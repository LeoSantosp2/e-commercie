import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import CheckoutPage, { metadata } from '@/app/finalizar-compra/page';
import { getCartProducts } from '@/containers/cart/actions';
import { CheckoutContainer } from '@/containers/checkout';
import { ApiError } from '@/services/api';
import { findCustomer } from '@/services/customers';

import { buildAccessToken } from '../../helpers/access-token';
import { storeCart } from '../../helpers/cart';
import { buildAddress, buildCustomer, uuid } from '../../helpers/factories';
import { catchRedirect } from '../../helpers/redirect';
import { cookieStore, openSession, resetSessions } from '../../helpers/session';

const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('next/headers', async () => {
  const helpers = await import('../../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));
vi.mock('@/containers/cart/actions');
vi.mock('@/containers/profile/actions');
vi.mock('@/services/customers');

const TOKEN = buildAccessToken({ sub: uuid(200) });
const LOAD_ERROR =
  'Não foi possível carregar seus endereços agora. Suas peças continuam no carrinho.';

// Componente assíncrono: a função é chamada e o resultado dela, renderizado
const renderContainer = async () => render(await CheckoutContainer());

beforeEach(() => {
  resetSessions();
  openSession('refresh-1', TOKEN);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  storeCart([{ productId: uuid(1), size: 'M', quantity: 1 }]);
  vi.mocked(getCartProducts).mockResolvedValue([
    {
      id: uuid(1),
      status: 'found',
      product: {
        name: 'Camiseta básica',
        price: 5990,
        stocks: [{ size: 'M', quantity: 3 }],
      },
    },
  ]);
});

describe('CheckoutPage', () => {
  it('should be the container, with the title of the page', () => {
    expect(metadata.title).toBe('Entrega e pagamento');
    expect(CheckoutPage().type).toBe(CheckoutContainer);
  });
});

describe('CheckoutContainer', () => {
  it('should offer the addresses of the user', async () => {
    vi.mocked(findCustomer).mockResolvedValue(
      buildCustomer({ addresses: [buildAddress()] }),
    );

    await renderContainer();

    expect(findCustomer).toHaveBeenCalledExactlyOnceWith(uuid(200), TOKEN);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    const main = within(screen.getByRole('main'));
    expect(
      await main.findByRole('radio', { name: /^Rua das Flores, 123/ }),
    ).toBeChecked();
    expect(
      main.getByRole('heading', { level: 1, name: 'Entrega e pagamento' }),
    ).toBeInTheDocument();
  });

  it('should explain when the user has no customer record', async () => {
    vi.mocked(findCustomer).mockResolvedValue(null);

    await renderContainer();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Entrega e pagamento' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^Sua conta não tem um cadastro de cliente/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(getCartProducts).not.toHaveBeenCalled();
  });

  it.each([403, 429, 500, 503])(
    'should offer a retry when the API fails with %i',
    async (status) => {
      vi.mocked(findCustomer).mockRejectedValue(new ApiError(status, 'Falha'));

      await renderContainer();

      expect(screen.getByText(LOAD_ERROR)).toBeInTheDocument();
      expect(screen.queryByRole('radio')).not.toBeInTheDocument();
      await userEvent.click(
        screen.getByRole('button', { name: 'Tentar novamente' }),
      );
      expect(router.refresh).toHaveBeenCalledTimes(1);
    },
  );

  it('should offer a retry when the session could not be renewed', async () => {
    cookieStore.delete('access_token');

    await renderContainer();

    expect(screen.getByText(LOAD_ERROR)).toBeInTheDocument();
    expect(findCustomer).not.toHaveBeenCalled();
  });

  it('should send a visitor to the login, which comes back here', async () => {
    resetSessions();

    await expect(catchRedirect(CheckoutContainer())).resolves.toMatchObject({
      url: '/login?destino=/finalizar-compra',
    });
    expect(findCustomer).not.toHaveBeenCalled();
  });

  it('should tell the login that the API refused the session', async () => {
    vi.mocked(findCustomer).mockRejectedValue(
      new ApiError(401, 'Token inválido'),
    );

    await expect(catchRedirect(CheckoutContainer())).resolves.toMatchObject({
      url: '/login?destino=/finalizar-compra&sessao=recusada',
    });
  });

  it('should not hide an unexpected error', async () => {
    vi.mocked(findCustomer).mockRejectedValue(new Error('bug'));

    await expect(CheckoutContainer()).rejects.toThrow('bug');
  });
});
