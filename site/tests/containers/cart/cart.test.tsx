import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CartContainer } from '@/containers/cart';
import { getCartProducts } from '@/containers/cart/actions';
import type {
  CartProduct,
  CartProductResult,
} from '@/containers/cart/cart-product';
import type { CartItem } from '@/utils/cart';

import { blockStorage, getStoredCart, storeCart } from '../../helpers/cart';
import { createDeferred } from '../../helpers/deferred';
import { uuid } from '../../helpers/factories';
import { getDecorativePaths } from '../../helpers/image';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

vi.mock('@/containers/cart/actions');
vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));

const SHIRT: CartItem = { productId: uuid(1), size: 'M', quantity: 2 };
const PANTS: CartItem = { productId: uuid(2), size: 'G', quantity: 1 };
const COAT: CartItem = { productId: uuid(3), size: 'P', quantity: 1 };

const SHIRT_LABEL = 'Camiseta básica, tamanho M';
const PANTS_LABEL = 'Calça jeans, tamanho G';
const SAVE_ERROR =
  'Não foi possível salvar a mudança neste navegador. O carrinho continua como estava.';

/** Resposta da Server Action por produto. O teste pode trocar as entradas. */
let catalog: Record<string, CartProductResult>;

function found(
  id: string,
  product: Partial<CartProduct> & Pick<CartProduct, 'name'>,
): CartProductResult {
  return {
    id,
    status: 'found',
    product: { price: 5990, stocks: [{ size: 'M', quantity: 3 }], ...product },
  };
}

function setShirtStock(quantity: number) {
  catalog[uuid(1)] = found(uuid(1), {
    name: 'Camiseta básica',
    stocks: [{ size: 'M', quantity }],
  });
}

async function openCart(items: unknown) {
  storeCart(items);
  const view = renderWithToaster(<CartContainer />);
  await screen.findByRole('region', { name: 'Peças' });
  return view;
}

const getButton = (name: string) => screen.getByRole('button', { name });
const getRows = () =>
  within(screen.getByRole('region', { name: 'Peças' })).getAllByRole(
    'listitem',
  );
const getSummary = () => screen.getByRole('region', { name: 'Resumo' });
const getQuantity = (label: string) =>
  screen.getByRole('group', { name: `Quantidade de ${label}` });
const getTitle = () => screen.getByRole('heading', { name: 'Seu carrinho' });

beforeEach(() => {
  catalog = {
    [uuid(1)]: found(uuid(1), {
      name: 'Camiseta básica',
      image: { storageKey: 'camiseta.webp' },
    }),
    [uuid(2)]: found(uuid(2), {
      name: 'Calça jeans',
      price: 12990,
      stocks: [{ size: 'G', quantity: 1 }],
    }),
    [uuid(3)]: found(uuid(3), {
      name: 'Casaco',
      price: 1_000_000,
      stocks: [{ size: 'P', quantity: 9 }],
    }),
  };
  vi.mocked(getCartProducts).mockImplementation(async (ids) =>
    (ids as string[]).map((id) => catalog[id]),
  );
});

describe('loading and empty states', () => {
  it('should not claim that the cart is empty in the server HTML', () => {
    const html = renderToString(<CartContainer />);

    expect(html).toContain('Carregando o carrinho...');
    expect(html).not.toContain('Seu carrinho está vazio');
  });

  it('should show the loading message until the products arrive', async () => {
    storeCart([SHIRT]);
    render(<CartContainer />);

    expect(screen.getByText('Carregando o carrinho...')).toBeInTheDocument();
    expect(await screen.findByText('Camiseta básica')).toBeInTheDocument();
    expect(
      screen.queryByText('Carregando o carrinho...'),
    ).not.toBeInTheDocument();
  });

  it.each([
    { saved: null },
    { saved: [] },
    { saved: 'texto' },
    { saved: [{ productId: 'x', size: 'M', quantity: 1 }] },
  ])(
    'should be empty, without calling the server, when $saved is saved',
    ({ saved }) => {
      storeCart(saved);
      render(<CartContainer />);

      expect(screen.getByText('Seu carrinho está vazio')).toBeInTheDocument();
      expect(screen.getByText('0 peças')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Ver roupas' })).toHaveAttribute(
        'href',
        '/',
      );
      expect(getCartProducts).not.toHaveBeenCalled();
    },
  );
});

describe('items and total', () => {
  it('should show each item with its price and link', async () => {
    const { container } = await openCart([SHIRT, PANTS]);

    const [shirt, pants] = getRows();
    expect(
      within(shirt).getByRole('link', { name: 'Camiseta básica' }),
    ).toHaveAttribute('href', `/produto/${uuid(1)}`);
    expect(shirt).toHaveTextContent('Tamanho M');
    expect(shirt).toHaveTextContent('R$ 119,80');
    expect(shirt).toHaveTextContent('R$ 59,90 cada');
    expect(pants).toHaveTextContent('Tamanho G');
    expect(pants).toHaveTextContent('R$ 129,90');
    expect(pants).not.toHaveTextContent('cada');
    expect(getDecorativePaths(container)).toEqual(['/uploads/camiseta.webp']);
  });

  it('should add up the pieces and the prices', async () => {
    await openCart([SHIRT, PANTS]);

    expect(screen.getByText('3 peças')).toBeInTheDocument();
    expect(getSummary()).toHaveTextContent('2 x Camiseta básica');
    expect(getSummary()).toHaveTextContent('1 x Calça jeans');
    expect(getSummary()).toHaveTextContent('Total R$ 249,70');
  });

  it('should format a total of ten thousand reais or more', async () => {
    await openCart([COAT]);

    expect(getSummary()).toHaveTextContent('Total R$ 10.000,00');
  });

  it('should ask once for a product that is in two sizes', async () => {
    catalog[uuid(1)] = found(uuid(1), {
      name: 'Camiseta básica',
      stocks: [
        { size: 'P', quantity: 1 },
        { size: 'M', quantity: 3 },
      ],
    });
    await openCart([SHIRT, { ...SHIRT, size: 'P', quantity: 1 }]);

    expect(getRows()).toHaveLength(2);
    expect(getCartProducts).toHaveBeenCalledExactlyOnceWith([uuid(1)]);
  });

  it('should split a large cart into calls of up to 20 products', async () => {
    const items = Array.from({ length: 21 }, (_, index) => {
      const id = uuid(100 + index);
      catalog[id] = found(id, { name: `Peça ${index}` });
      return { productId: id, size: 'M', quantity: 1 };
    });

    await openCart(items);

    await waitFor(() =>
      expect(getSummary()).toHaveTextContent('Total R$ 1.257,90'),
    );
    const sizes = vi
      .mocked(getCartProducts)
      .mock.calls.map(([ids]) => (ids as string[]).length);
    expect(sizes).toEqual([20, 1]);
  });

  it('should fetch only the product added in another tab', async () => {
    await openCart([SHIRT]);

    act(() => {
      storeCart([SHIRT, PANTS]);
      window.dispatchEvent(new StorageEvent('storage', { key: 'cart' }));
    });

    expect(getSummary()).toHaveTextContent('Calculando o total...');
    expect(getRows()[1]).toHaveTextContent('Carregando a peça...');
    await waitFor(() =>
      expect(getSummary()).toHaveTextContent('Total R$ 249,70'),
    );
    expect(vi.mocked(getCartProducts).mock.calls).toEqual([
      [[uuid(1)]],
      [[uuid(2)]],
    ]);
  });
});

describe('quantity', () => {
  it('should change the quantity, the total and the storage', async () => {
    await openCart([SHIRT]);

    await userEvent.click(getButton(`Aumentar quantidade de ${SHIRT_LABEL}`));
    expect(getQuantity(SHIRT_LABEL)).toHaveTextContent('3');
    expect(getSummary()).toHaveTextContent('Total R$ 179,70');
    expect(getStoredCart()).toEqual([{ ...SHIRT, quantity: 3 }]);

    await userEvent.click(getButton(`Diminuir quantidade de ${SHIRT_LABEL}`));
    await userEvent.click(getButton(`Diminuir quantidade de ${SHIRT_LABEL}`));
    expect(getQuantity(SHIRT_LABEL)).toHaveTextContent('1');
    expect(getSummary()).toHaveTextContent('Total R$ 59,90');
    expect(getStoredCart()).toEqual([{ ...SHIRT, quantity: 1 }]);
    expect(getCartProducts).toHaveBeenCalledTimes(1);
  });

  it('should stop at the stock, keeping the focus on the button', async () => {
    await openCart([SHIRT]);
    const increase = getButton(`Aumentar quantidade de ${SHIRT_LABEL}`);
    expect(
      screen.queryByText('Quantidade máxima em estoque'),
    ).not.toBeInTheDocument();

    act(() => increase.focus());
    await userEvent.keyboard('{Enter}{Enter}{Enter}');

    expect(getStoredCart()).toEqual([{ ...SHIRT, quantity: 3 }]);
    expect(
      screen.getByText('Quantidade máxima em estoque'),
    ).toBeInTheDocument();
    expect(increase).toHaveAttribute('aria-disabled', 'true');
    expect(increase).toHaveFocus();
  });

  it('should not go below one piece', async () => {
    await openCart([{ ...SHIRT, quantity: 1 }]);
    const decrease = getButton(`Diminuir quantidade de ${SHIRT_LABEL}`);

    await userEvent.click(decrease);

    expect(decrease).toHaveAttribute('aria-disabled', 'true');
    expect(getStoredCart()).toEqual([{ ...SHIRT, quantity: 1 }]);
  });

  it('should warn and keep the quantity when the browser does not save', async () => {
    await openCart([SHIRT]);
    blockStorage('setItem');

    await userEvent.click(getButton(`Aumentar quantidade de ${SHIRT_LABEL}`));

    expect(screen.getByText(SAVE_ERROR)).toBeInTheDocument();
    expect(getQuantity(SHIRT_LABEL)).toHaveTextContent('2');
  });
});

describe('remove and undo', () => {
  it('should remove the item and move the focus to the next one', async () => {
    await openCart([SHIRT, PANTS]);

    await userEvent.click(getButton(`Remover ${SHIRT_LABEL}`));

    expect(getStoredCart()).toEqual([PANTS]);
    expect(
      screen.getByText(`${SHIRT_LABEL}, saiu do carrinho.`),
    ).toBeInTheDocument();
    expect(getToasts()).toEqual([]);
    expect(getRows()).toHaveLength(1);
    expect(getRows()[0]).toHaveTextContent('Calça jeans');
    expect(getRows()[0]).toHaveFocus();
    expect(getSummary()).toHaveTextContent('Total R$ 129,90');
  });

  it('should move the focus to the previous item after removing the last', async () => {
    await openCart([SHIRT, PANTS]);

    await userEvent.click(getButton(`Remover ${PANTS_LABEL}`));

    expect(getRows()).toHaveLength(1);
    expect(getRows()[0]).toHaveFocus();
  });

  it('should restore the item to its position with the same quantity', async () => {
    await openCart([SHIRT, PANTS]);
    await userEvent.click(getButton(`Remover ${SHIRT_LABEL}`));

    await userEvent.click(getButton('Desfazer'));

    expect(getStoredCart()).toEqual([SHIRT, PANTS]);
    expect(getRows()[0]).toHaveTextContent('Camiseta básica');
    expect(getRows()[0]).toHaveFocus();
    expect(getToastTexts()).toEqual([
      `${SHIRT_LABEL}, voltou para o carrinho.`,
    ]);
    // A mensagem da remoção e o botão Desfazer saem junto
    expect(screen.queryByText(/saiu do carrinho/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Desfazer' }),
    ).not.toBeInTheDocument();
  });

  it('should allow undoing after the cart becomes empty', async () => {
    await openCart([SHIRT]);

    await userEvent.click(getButton(`Remover ${SHIRT_LABEL}`));
    expect(screen.getByText('Seu carrinho está vazio')).toBeInTheDocument();
    expect(getTitle()).toHaveFocus();

    await userEvent.click(getButton('Desfazer'));
    expect(getStoredCart()).toEqual([SHIRT]);
    expect(getRows()[0]).toHaveTextContent('Camiseta básica');
  });

  it('should keep the item when the browser does not save the removal', async () => {
    await openCart([SHIRT]);
    blockStorage('setItem');

    await userEvent.click(getButton(`Remover ${SHIRT_LABEL}`));

    expect(screen.getByText(SAVE_ERROR)).toBeInTheDocument();
    expect(getRows()).toHaveLength(1);
    expect(
      screen.queryByRole('button', { name: 'Desfazer' }),
    ).not.toBeInTheDocument();
  });

  it('should warn when the browser does not save the undo', async () => {
    await openCart([SHIRT, PANTS]);
    await userEvent.click(getButton(`Remover ${SHIRT_LABEL}`));
    blockStorage('setItem');

    await userEvent.click(getButton('Desfazer'));

    expect(screen.getByText(SAVE_ERROR)).toBeInTheDocument();
    expect(getToasts()).toEqual([]);
    expect(getRows()).toHaveLength(1);
    expect(getTitle()).toHaveFocus();
  });
});

describe('items with problems', () => {
  it('should leave a deleted product out of the total', async () => {
    catalog[uuid(1)] = { id: uuid(1), status: 'not-found' };
    await openCart([SHIRT, PANTS]);

    const [shirt] = getRows();
    expect(shirt).toHaveTextContent('Peça indisponível');
    expect(shirt).toHaveTextContent(
      'Esta peça não é mais vendida e está fora do total.',
    );
    expect(within(shirt).queryByRole('link')).not.toBeInTheDocument();
    expect(within(shirt).queryByRole('group')).not.toBeInTheDocument();
    expect(getSummary()).toHaveTextContent(
      /Fora do total\s*Peça indisponível, tamanho M/,
    );
    expect(getSummary()).toHaveTextContent('Total R$ 129,90');

    await userEvent.click(getButton('Remover Peça indisponível, tamanho M'));
    expect(getStoredCart()).toEqual([PANTS]);
  });

  it.each([
    ['has no stock', [{ size: 'M' as const, quantity: 0 }]],
    ['is no longer registered', [{ size: 'P' as const, quantity: 9 }]],
  ])('should leave out of the total a size that %s', async (_, stocks) => {
    catalog[uuid(1)] = found(uuid(1), { name: 'Camiseta básica', stocks });
    await openCart([SHIRT, PANTS]);

    const [shirt] = getRows();
    expect(shirt).toHaveTextContent(
      'Este tamanho esgotou e está fora do total.',
    );
    expect(within(shirt).queryByRole('group')).not.toBeInTheDocument();
    expect(shirt).not.toHaveTextContent('R$');
    expect(getSummary()).toHaveTextContent(
      /Fora do total\s*Camiseta básica, tamanho M/,
    );
    expect(getSummary()).toHaveTextContent('Total R$ 129,90');
  });

  it('should offer to reduce the quantity to the current stock', async () => {
    setShirtStock(2);
    await openCart([{ ...SHIRT, quantity: 5 }]);

    expect(getRows()[0]).toHaveTextContent(
      'Só restam 2 peças neste tamanho. Ajuste a quantidade para incluir no total.',
    );
    expect(getSummary()).toHaveTextContent('Total R$ 0,00');

    await userEvent.click(getButton(`Ajustar para 2 peças: ${SHIRT_LABEL}`));

    expect(getStoredCart()).toEqual([SHIRT]);
    expect(getSummary()).toHaveTextContent('Total R$ 119,80');
    expect(getSummary()).not.toHaveTextContent('Fora do total');
    expect(getRows()[0]).toHaveFocus();
  });

  it('should use the singular when one piece is left', async () => {
    setShirtStock(1);
    await openCart([SHIRT]);

    expect(getRows()[0]).toHaveTextContent('Só resta 1 peça neste tamanho.');
    expect(
      getButton(`Ajustar para 1 peça: ${SHIRT_LABEL}`),
    ).toBeInTheDocument();
  });

  it('should keep the quantity when the adjustment is not saved', async () => {
    setShirtStock(1);
    await openCart([SHIRT]);
    blockStorage('setItem');

    await userEvent.click(getButton(`Ajustar para 1 peça: ${SHIRT_LABEL}`));

    expect(screen.getByText(SAVE_ERROR)).toBeInTheDocument();
    expect(getQuantity(SHIRT_LABEL)).toHaveTextContent('2');
  });
});

describe('failures', () => {
  it('should explain that nothing was lost and allow a retry', async () => {
    vi.mocked(getCartProducts).mockRejectedValueOnce(new Error('offline'));
    storeCart([SHIRT]);
    render(<CartContainer />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o carrinho agora. Suas peças continuam salvas.',
    );
    expect(getStoredCart()).toEqual([SHIRT]);

    await userEvent.click(getButton('Tentar novamente'));

    expect(await screen.findByText('Camiseta básica')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(getCartProducts).toHaveBeenCalledTimes(2);
  });

  it('should hide the total and fetch again only what failed', async () => {
    const shirt = catalog[uuid(1)];
    catalog[uuid(1)] = { id: uuid(1), status: 'failed' };
    await openCart([SHIRT, PANTS]);

    expect(getRows()[0]).toHaveTextContent(
      'Não foi possível carregar esta peça agora.',
    );
    expect(getSummary()).toHaveTextContent(
      'Algumas peças não foram carregadas.',
    );
    expect(getSummary()).not.toHaveTextContent('Total R$');
    expect(
      screen.queryByRole('link', { name: 'Finalizar compra' }),
    ).not.toBeInTheDocument();

    catalog[uuid(1)] = shirt;
    await userEvent.click(getButton('Tentar novamente'));

    await waitFor(() =>
      expect(getSummary()).toHaveTextContent('Total R$ 249,70'),
    );
    expect(
      screen.getByRole('link', { name: 'Finalizar compra' }),
    ).toBeInTheDocument();
    expect(getCartProducts).toHaveBeenLastCalledWith([uuid(1)]);
  });

  it('should treat a product missing from the answer as failed', async () => {
    vi.mocked(getCartProducts).mockResolvedValue([catalog[uuid(2)]]);

    await openCart([SHIRT, PANTS]);

    expect(getRows()[0]).toHaveTextContent('Peça não carregada');
  });

  it('should recover the focus that the browser takes from the button', async () => {
    const shirt = catalog[uuid(1)];
    catalog[uuid(1)] = { id: uuid(1), status: 'failed' };
    await openCart([SHIRT, PANTS]);
    const { promise, resolve } = createDeferred<CartProductResult[]>();
    vi.mocked(getCartProducts).mockReturnValueOnce(promise);

    await userEvent.click(getButton('Tentar novamente'));
    // O jsdom não tira o foco de um botão desativado, como os navegadores fazem
    act(() => getButton('Carregando...').blur());
    await act(async () => resolve([shirt]));

    expect(screen.getByRole('heading', { name: 'Resumo' })).toHaveFocus();
  });
});

describe('checkout', () => {
  it('should lead to the checkout', async () => {
    await openCart([SHIRT]);

    expect(
      screen.getByRole('link', { name: 'Finalizar compra' }),
    ).toHaveAttribute('href', '/finalizar-compra');
  });

  it('should say once that the shipping comes later, out of the total', async () => {
    await openCart([SHIRT, PANTS]);

    const shipping = within(getSummary()).getAllByText('Frete');
    expect(shipping).toHaveLength(1);
    expect(shipping[0].closest('li')).toHaveTextContent(
      'Calculado na próxima etapa',
    );
    expect(getSummary()).toHaveTextContent('Total R$ 249,70');
  });

  it('should offer to continue shopping', async () => {
    await openCart([SHIRT]);

    expect(
      screen.getByRole('link', { name: 'Continuar comprando' }),
    ).toHaveAttribute('href', '/');
  });
});
