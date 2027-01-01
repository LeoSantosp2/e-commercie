import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { startTransition, useEffect, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getCartProducts } from '@/containers/cart/actions';
import type {
  CartProduct,
  CartProductResult,
} from '@/containers/cart/cart-product';
import { Checkout } from '@/containers/checkout/checkout';
import { addAddress, type ProfileResult } from '@/containers/profile/actions';
import type { Address } from '@/types/customer';
import type { CartItem } from '@/utils/cart';

import { getStoredCart, storeCart } from '../../helpers/cart';
import { createDeferred } from '../../helpers/deferred';
import { buildAddress, EMPTY_ADDRESS, uuid } from '../../helpers/factories';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

vi.mock('@/containers/cart/actions');
vi.mock('@/containers/profile/actions');
vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));

const SHIRT: CartItem = { productId: uuid(1), size: 'M', quantity: 2 };
const PANTS: CartItem = { productId: uuid(2), size: 'G', quantity: 1 };

const HOME = buildAddress({ id: uuid(301) });
const WORK = buildAddress({
  id: uuid(302),
  address: 'Avenida Paulista',
  number: 1000,
  complement: null,
  neighborhood: 'Bela Vista',
  zipCode: '01310100',
});
const HOME_NAME = /^Rua das Flores, 123/;
const WORK_NAME = /^Avenida Paulista, 1000/;
const NEW_NAME = /^Rua Nova, 10/;
const OPEN_FORM = 'Entregar em outro endereço';
const PIX = 'Gerar código Pix';

const CARD_NUMBER = '4111 1111 1111 1111';
const CARD = {
  'Número do cartão': CARD_NUMBER,
  'Nome impresso no cartão': 'MARIA TITULAR',
  Validade: '12/99',
  CVV: '987',
};

/** Resposta da Server Action por produto. O teste pode trocar as entradas. */
let catalog: Record<string, CartProductResult>;
/** Os endereços do servidor. A página os recebe de novo com `refresh`. */
let saved: Address[];
let refresh: () => void;

function found(id: string, product: CartProduct): CartProductResult {
  return { id, status: 'found', product };
}

function Screen() {
  const [addresses, setAddresses] = useState(saved);

  useEffect(() => {
    // Como o Next.js, que entrega a página nova junto com o resultado da action
    refresh = () => startTransition(() => setAddresses(saved));
  }, []);

  return <Checkout addresses={addresses} />;
}

function open(items: CartItem[], addresses: Address[]) {
  saved = addresses;
  storeCart(items);
  renderWithToaster(<Screen />);
}

async function openCheckout({ items = [SHIRT], addresses = [HOME] } = {}) {
  open(items, addresses);
  await screen.findByRole('region', { name: 'Resumo' });
}

const getButton = (name: string | RegExp) =>
  screen.getByRole('button', { name });
const click = (name: string | RegExp) => userEvent.click(getButton(name));
const getRadio = (name: RegExp | string) => screen.getByRole('radio', { name });
const choose = (name: RegExp | string) => userEvent.click(getRadio(name));
const getSummary = () => screen.getByRole('region', { name: 'Resumo' });
/** O que falta para confirmar. */
const getProblem = () => within(getSummary()).getByRole('status');
const queryForm = () => screen.queryByRole('form', { name: 'Novo endereço' });
const getForm = () =>
  within(screen.getByRole('form', { name: 'Novo endereço' }));
const findResult = () =>
  screen.findByRole('region', { name: 'Resultado da simulação' });

async function fillAddress() {
  const values = {
    Endereço: 'Rua Nova',
    Número: '10',
    Bairro: 'Jardim',
    CEP: '04001001',
    Cidade: 'Campinas',
  };
  for (const [label, text] of Object.entries(values)) {
    await userEvent.type(getForm().getByLabelText(label), text);
  }
  await userEvent.selectOptions(getForm().getByLabelText('Estado'), 'SP');
}

async function fillCard(changes: Partial<typeof CARD> = {}) {
  for (const [label, text] of Object.entries({ ...CARD, ...changes })) {
    await userEvent.clear(screen.getByLabelText(label));
    await userEvent.type(screen.getByLabelText(label), text);
  }
}

beforeEach(() => {
  // O jsdom não tem layout, então não implementa a rolagem
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

  catalog = {
    [uuid(1)]: found(uuid(1), {
      name: 'Camiseta básica',
      price: 5990,
      stocks: [{ size: 'M', quantity: 3 }],
    }),
    [uuid(2)]: found(uuid(2), {
      name: 'Calça jeans',
      price: 12990,
      stocks: [{ size: 'G', quantity: 1 }],
    }),
  };
  vi.mocked(getCartProducts).mockImplementation(async (ids) =>
    (ids as string[]).map((id) => catalog[id]),
  );
  vi.mocked(addAddress).mockImplementation(async (input) => {
    const { number, zipCode, ...texts } = input as Record<string, string>;
    saved = [
      ...saved,
      buildAddress({
        ...texts,
        id: uuid(350),
        number: Number(number),
        zipCode: zipCode.replace('-', ''),
      }),
    ];
    refresh();
    return { status: 'success' };
  });
});

describe('cart states', () => {
  it('should not claim that the cart is empty in the server HTML', () => {
    const html = renderToString(<Checkout addresses={[HOME]} />);

    expect(html).toContain('Carregando a compra...');
    expect(html).not.toContain('Seu carrinho está vazio');
  });

  it('should wait for the products before offering to confirm', async () => {
    open([SHIRT], [HOME]);

    expect(screen.getByText('Carregando a compra...')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(await screen.findByText('2 x Camiseta básica')).toBeInTheDocument();
    expect(
      screen.queryByText('Carregando a compra...'),
    ).not.toBeInTheDocument();
  });

  it('should only lead to the store with an empty cart', () => {
    open([], [HOME]);

    expect(screen.getByText('Seu carrinho está vazio')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver roupas' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(getCartProducts).not.toHaveBeenCalled();
  });

  it('should lead to the cart when nothing in it can be bought', async () => {
    catalog[uuid(1)] = { id: uuid(1), status: 'not-found' };
    open([SHIRT, { ...PANTS, quantity: 2 }], [HOME]);

    expect(
      await screen.findByText(
        'Nenhuma peça do carrinho pode ser comprada agora.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Voltar ao carrinho' }),
    ).toHaveAttribute('href', '/carrinho');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should leave the unavailable pieces out of the purchase', async () => {
    catalog[uuid(2)] = { id: uuid(2), status: 'not-found' };
    await openCheckout({ items: [SHIRT, PANTS] });

    expect(getSummary()).toHaveTextContent(
      /Fora do total\s*Peça indisponível, tamanho G/,
    );
    expect(getSummary()).toHaveTextContent('Total R$ 139,70');

    await click(PIX);
    expect(await findResult()).toHaveTextContent('2 peças, R$ 139,70');
  });

  it('should allow a retry when no piece was loaded', async () => {
    vi.mocked(getCartProducts).mockRejectedValueOnce(new Error('offline'));
    open([SHIRT], [HOME]);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar suas peças agora. Elas continuam no carrinho.',
    );
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    const { promise, resolve } = createDeferred<CartProductResult[]>();
    vi.mocked(getCartProducts).mockReturnValueOnce(promise);

    await click('Tentar novamente');
    // O jsdom não tira o foco de um botão desativado, como os navegadores fazem
    act(() => getButton('Carregando...').blur());
    await act(async () => resolve([catalog[uuid(1)]]));

    expect(getSummary()).toHaveTextContent('Total R$ 139,70');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('should not confirm without the price of every piece', async () => {
    const shirt = catalog[uuid(1)];
    catalog[uuid(1)] = { id: uuid(1), status: 'failed' };
    await openCheckout({ items: [SHIRT, PANTS] });

    expect(getSummary()).toHaveTextContent(
      'Algumas peças não foram carregadas.',
    );
    expect(getSummary()).not.toHaveTextContent('Total R$');
    expect(screen.queryByRole('button', { name: PIX })).not.toBeInTheDocument();
    await choose('Cartão de crédito');
    expect(screen.queryByLabelText('Parcelas')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Pagar/ }),
    ).not.toBeInTheDocument();

    const { promise, resolve } = createDeferred<CartProductResult[]>();
    vi.mocked(getCartProducts).mockReturnValueOnce(promise);
    await click('Tentar novamente');
    act(() => getButton('Carregando...').blur());
    await act(async () => resolve([shirt]));

    expect(getCartProducts).toHaveBeenLastCalledWith([uuid(1)]);
    expect(getSummary()).toHaveTextContent('Total R$ 269,60');
    expect(screen.getByRole('heading', { name: 'Resumo' })).toHaveFocus();
  });

  it('should not take the focus from who moved on during the retry', async () => {
    const shirt = catalog[uuid(1)];
    catalog[uuid(1)] = { id: uuid(1), status: 'failed' };
    await openCheckout({ items: [SHIRT, PANTS] });
    const { promise, resolve } = createDeferred<CartProductResult[]>();
    vi.mocked(getCartProducts).mockReturnValueOnce(promise);

    await click('Tentar novamente');
    await choose(/^Expressa/);
    await act(async () => resolve([shirt]));

    expect(getSummary()).toHaveTextContent('Total R$ 284,60');
    expect(getRadio(/^Expressa/)).toHaveFocus();
  });
});

describe('shipping and total', () => {
  it('should warn that it is a simulation', async () => {
    await openCheckout();

    expect(
      screen.getByText(/nenhum pedido ou pagamento é feito/),
    ).toBeInTheDocument();
  });

  it('should add the chosen shipping to the total', async () => {
    await openCheckout();

    expect(getRadio(/^Econômica/)).toBeChecked();
    expect(getSummary()).toHaveTextContent('Frete (Econômica)R$ 19,90');
    expect(getSummary()).toHaveTextContent('Total R$ 139,70');

    await choose(/^Expressa/);

    expect(getRadio(/^Econômica/)).not.toBeChecked();
    expect(getSummary()).toHaveTextContent('Frete (Expressa)R$ 34,90');
    expect(getSummary()).toHaveTextContent('Total R$ 154,70');
  });

  it('should show the shipping once, without the text of the cart', async () => {
    await openCheckout();

    expect(within(getSummary()).getAllByText(/Frete/)).toHaveLength(1);
    expect(
      screen.queryByText('Calculado na próxima etapa'),
    ).not.toBeInTheDocument();
  });

  it('should lead back to the cart', async () => {
    await openCheckout();

    expect(
      screen.getByRole('link', { name: 'Voltar ao carrinho' }),
    ).toHaveAttribute('href', '/carrinho');
  });
});

describe('address', () => {
  it('should start with the first and deliver to the chosen one', async () => {
    await openCheckout({ addresses: [HOME, WORK] });
    expect(getRadio(HOME_NAME)).toBeChecked();
    expect(getRadio(/Apto 45\s*Centro\s*São Paulo, SP, 01001-000/)).toBe(
      getRadio(HOME_NAME),
    );

    await choose(WORK_NAME);
    expect(getRadio(HOME_NAME)).not.toBeChecked();
    await click(PIX);

    const result = await findResult();
    expect(result).toHaveTextContent('Avenida Paulista, 1000');
    expect(result).toHaveTextContent('Bela Vista, São Paulo, SP');
    expect(result).not.toHaveTextContent('Rua das Flores');
  });

  it('should show only what exists of an incomplete address', async () => {
    await openCheckout({
      addresses: [buildAddress({ ...EMPTY_ADDRESS, city: 'Recife' })],
    });

    expect(getRadio(/^Endereço incompleto\s*Recife$/)).toBeChecked();
  });

  it('should require an address from who has none', async () => {
    await openCheckout({ addresses: [] });

    expect(queryForm()).toBeInTheDocument();
    expect(
      screen.queryByRole('radiogroup', { name: 'Endereço de entrega' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cancelar' }),
    ).not.toBeInTheDocument();
    // Ninguém abriu o formulário: o foco continua no começo da página
    expect(document.body).toHaveFocus();

    await click(PIX);

    expect(getProblem()).toHaveTextContent(
      'Salve um endereço de entrega para continuar.',
    );
    expect(getForm().getByLabelText('Endereço')).toHaveFocus();
    expect(screen.queryByText('Nenhum pedido foi feito')).toBeNull();
  });

  it('should deliver to the first address that was just added', async () => {
    await openCheckout({ addresses: [] });
    await fillAddress();
    await click('Salvar endereço');

    await waitFor(() => expect(getRadio(NEW_NAME)).toHaveFocus());
    await click(PIX);

    expect(await findResult()).toHaveTextContent('Rua Nova, 10');
  });

  it('should save, choose and focus a new address', async () => {
    await openCheckout({ addresses: [HOME, WORK] });
    await click(OPEN_FORM);
    expect(getForm().getByLabelText('Endereço')).toHaveFocus();
    await fillAddress();
    await click('Salvar endereço');

    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Rua Nova, 10 foi adicionado.']),
    );
    expect(addAddress).toHaveBeenCalledExactlyOnceWith(
      {
        address: 'Rua Nova',
        number: '10',
        complement: '',
        neighborhood: 'Jardim',
        zipCode: '04001-001',
        city: 'Campinas',
        state: 'SP',
      },
      '/finalizar-compra',
    );
    expect(queryForm()).not.toBeInTheDocument();
    expect(getRadio(NEW_NAME)).toBeChecked();
    await waitFor(() => expect(getRadio(NEW_NAME)).toHaveFocus());

    // Ainda dá para voltar a um dos anteriores
    await choose(HOME_NAME);
    expect(getRadio(NEW_NAME)).not.toBeChecked();
  });

  it('should not confirm with the form open, until it is canceled', async () => {
    await openCheckout();
    await click(OPEN_FORM);

    await click(PIX);

    expect(getProblem()).toHaveTextContent(
      'Salve ou cancele o novo endereço para continuar.',
    );
    expect(getForm().getByLabelText('Endereço')).toHaveFocus();

    await click('Cancelar');
    expect(getProblem()).toBeEmptyDOMElement();
    expect(getButton(OPEN_FORM)).toHaveFocus();
    expect(getRadio(HOME_NAME)).toBeChecked();
    expect(addAddress).not.toHaveBeenCalled();

    await click(PIX);
    expect(await findResult()).toBeInTheDocument();
  });

  it('should keep the form and the choice when the address is not saved', async () => {
    const failure: ProfileResult = { status: 'failed', message: 'Fora do ar' };
    vi.mocked(addAddress).mockResolvedValue(failure);
    await openCheckout();
    await click(OPEN_FORM);
    await fillAddress();
    await click('Salvar endereço');

    await waitFor(() =>
      expect(getForm().getByRole('status')).toHaveTextContent('Fora do ar'),
    );
    expect(getForm().getByLabelText('Endereço')).toHaveValue('Rua Nova');
    expect(getRadio(HOME_NAME)).toBeChecked();
    expect(getToasts()).toEqual([]);
  });
});

describe('card', () => {
  beforeEach(async () => {
    await openCheckout();
    await choose('Cartão de crédito');
  });

  const pay = () => click(/^Pagar/);

  it('should mask what is typed', async () => {
    await userEvent.type(
      screen.getByLabelText('Número do cartão'),
      '4111-1111x111111119',
    );
    await userEvent.type(screen.getByLabelText('Validade'), '1299');
    await userEvent.type(screen.getByLabelText('CVV'), '12345');

    expect(screen.getByLabelText('Número do cartão')).toHaveValue(CARD_NUMBER);
    expect(screen.getByLabelText('Validade')).toHaveValue('12/99');
    expect(screen.getByLabelText('CVV')).toHaveValue('1234');
  });

  it('should keep the caret in place when a digit is fixed', async () => {
    const field = screen.getByLabelText<HTMLInputElement>('Número do cartão');
    await userEvent.type(field, '41111111');
    // 41|11 1111
    field.setSelectionRange(2, 2);

    await userEvent.keyboard('5');

    expect(field).toHaveValue('4151 1111 1');
    expect(field.selectionStart).toBe(3);
  });

  it('should describe the invalid fields only after trying to pay', async () => {
    expect(screen.getByLabelText('CVV')).toHaveAttribute(
      'aria-invalid',
      'false',
    );

    await pay();

    expect(getProblem()).toHaveTextContent('Confira os dados do cartão.');
    expect(screen.getByLabelText('Número do cartão')).toHaveFocus();
    expect(
      screen.getByLabelText('Número do cartão'),
    ).toHaveAccessibleDescription('Confira o número do cartão.');
    expect(screen.getByLabelText('CVV')).toHaveAccessibleDescription(
      'São 3 ou 4 números.',
    );
    expect(screen.queryByText('Nenhum pedido foi feito')).toBeNull();
  });

  it('should focus the first invalid field and clear the error when fixed', async () => {
    await fillCard({ Validade: '01/20' });
    await pay();

    const expiry = screen.getByLabelText('Validade');
    expect(expiry).toHaveFocus();
    expect(expiry).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('CVV')).toHaveAttribute(
      'aria-invalid',
      'false',
    );

    await userEvent.clear(expiry);
    await userEvent.type(expiry, '1299');
    expect(expiry).toHaveAttribute('aria-invalid', 'false');
    expect(getProblem()).toBeEmptyDOMElement();
  });

  it('should not require the card for another method', async () => {
    await pay();
    await choose('Pix');

    expect(getProblem()).toBeEmptyDOMElement();
    await click(PIX);
    expect(await findResult()).toBeInTheDocument();
  });

  it('should split the total, with the shipping, into installments', async () => {
    const select = screen.getByLabelText('Parcelas');
    const getOptions = () =>
      within(select)
        .getAllByRole('option')
        .map(({ textContent }) => textContent?.replace(/\s/g, ' '));

    expect(getOptions()).toHaveLength(6);
    expect(getOptions()[0]).toBe('À vista, R$ 139,70');
    expect(getOptions()[1]).toBe('2 x de R$ 69,85 sem juros');
    expect(getOptions()[5]).toBe('6 x de R$ 23,28 sem juros');

    await userEvent.selectOptions(select, '3');
    expect(select).toHaveValue('3');
    await choose(/^Expressa/);
    expect(getOptions()[0]).toBe('À vista, R$ 154,70');
    expect(getButton(/^Pagar\sR\$\s154,70$/)).toBeInTheDocument();
  });

  it('should never let the data of the card leave the page', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const url = location.href;
    vi.mocked(getCartProducts).mockClear();

    await fillCard();
    // Dentro de um formulário, Enter o enviaria
    await userEvent.type(screen.getByLabelText('CVV'), '{Enter}');
    expect(
      screen.getByLabelText<HTMLInputElement>('Número do cartão').form,
    ).toBeNull();
    for (const label of Object.keys(CARD)) {
      expect(screen.getByLabelText(label)).toHaveAttribute(
        'autocomplete',
        'off',
      );
    }
    await pay();

    const result = await findResult();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(getCartProducts).not.toHaveBeenCalled();
    expect(addAddress).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(sessionStorage).toHaveLength(0);
    expect(document.cookie).toBe('');
    expect(location.href).toBe(url);
    // Nem continua na tela
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(result).not.toHaveTextContent(/1111|MARIA TITULAR|987/);
  });
});

describe('confirmation', () => {
  beforeEach(() => openCheckout());

  it.each([
    { method: 'Pix', confirm: PIX, image: 'QR code de exemplo' },
    {
      method: 'Boleto',
      confirm: 'Gerar boleto',
      image: 'Código de barras de exemplo',
    },
    { method: 'Cartão de crédito', confirm: /^Pagar/, image: undefined },
  ])(
    'should say that no order was placed with $method',
    async ({ method, confirm, image }) => {
      await choose(method);
      if (!image) await fillCard();
      await choose(/^Expressa/);
      await click(confirm);

      const result = await findResult();
      const title = screen.getByRole('heading', { level: 1 });
      expect(title).toHaveTextContent('Nenhum pedido foi feito');
      expect(title).toHaveFocus();
      expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
      expect(result).toHaveTextContent(
        'Nada foi cobrado, e suas peças continuam no carrinho.',
      );
      expect(result).toHaveTextContent('2 peças, R$ 154,70');
      expect(result).toHaveTextContent('Rua das Flores, 123');
      expect(result).toHaveTextContent('Expressa, até 3 dias úteis');
      expect(getStoredCart()).toEqual([SHIRT]);
      expect(
        screen.getByRole('link', { name: 'Voltar à loja' }),
      ).toHaveAttribute('href', '/');

      // Só o Pix e o boleto têm um código, apresentado como exemplo
      expect(
        screen.queryAllByRole('img').map((code) => code.ariaLabel),
      ).toEqual(image ? [image] : []);
      expect(
        screen.queryAllByText('Código de exemplo: não serve para pagar.'),
      ).toHaveLength(image ? 1 : 0);
    },
  );
});

describe('copying the code', () => {
  const FAILURE = 'Não deu para copiar. Selecione o código acima e copie.';
  const writeText = vi.fn<(text: string) => Promise<void>>();

  function setClipboard(clipboard?: object) {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: clipboard,
    });
  }

  beforeEach(async () => {
    setClipboard({ writeText });
    await openCheckout();
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it.each([
    ['Pix', PIX, 'Copiar código Pix', 'EXEMPLO-PIX-PAYCOMMERCIE-1042'],
    [
      'Boleto',
      'Gerar boleto',
      'Copiar código do boleto',
      '00000.00000 00000.000000 00000.000000 0 00000000000000',
    ],
  ])(
    'should copy the code of the %s on the screen',
    async (method, confirm, copy, code) => {
      writeText.mockResolvedValue();
      await choose(method);
      await click(confirm);
      expect(screen.getByText(code)).toBeInTheDocument();

      await click(copy);

      await waitFor(() =>
        expect(getToastTexts()).toEqual(['Código de exemplo copiado.']),
      );
      expect(writeText).toHaveBeenCalledExactlyOnceWith(code);
      expect(screen.queryByText(FAILURE)).not.toBeInTheDocument();
    },
  );

  it('should explain how to copy by hand when it fails, until it works', async () => {
    writeText.mockRejectedValueOnce(new DOMException('', 'NotAllowedError'));
    writeText.mockResolvedValueOnce();
    await click(PIX);

    await click('Copiar código Pix');
    expect(await screen.findByText(FAILURE)).toBeInTheDocument();
    expect(getToasts()).toEqual([]);

    await click('Copiar código Pix');
    await waitFor(() => expect(getToasts()).toHaveLength(1));
    expect(screen.queryByText(FAILURE)).not.toBeInTheDocument();
  });

  // Fora de HTTPS, o navegador não oferece a área de transferência
  it('should also explain it when the browser has no clipboard', async () => {
    setClipboard(undefined);
    await click(PIX);

    await click('Copiar código Pix');

    expect(await screen.findByText(FAILURE)).toBeInTheDocument();
    expect(getToasts()).toEqual([]);
  });
});
