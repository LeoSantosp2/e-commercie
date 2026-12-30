import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { startTransition, useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { addProduct } from '@/containers/admin-products/actions';
import { ProductForm } from '@/containers/admin-products/product-form';
import type { SaveResult } from '@/utils/run-as-employee';

import { createDeferred } from '../../helpers/deferred';
import { buildCategory, uuid } from '../../helpers/factories';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));
vi.mock('@/containers/admin-products/actions');

const PANTS = buildCategory({ id: uuid(901), name: 'Calças' });
const SHIRTS = buildCategory({ id: uuid(902), name: 'Camisetas' });

const NAME_ERROR = 'Digite o nome do produto.';
const PRICE_ERROR = 'Digite um preço maior que zero.';
const STOCKS_ERROR = 'Digite a quantidade de pelo menos um tamanho.';
const OFFLINE =
  'Não foi possível conectar ao servidor. Tente novamente mais tarde.';

/** Entrega a lista nova como o Next.js, junto com o resultado da action. */
let refresh: (categories: (typeof PANTS)[]) => void;

function Screen() {
  const [categories, setCategories] = useState([PANTS, SHIRTS]);

  useEffect(() => {
    refresh = (next) => startTransition(() => setCategories(next));
  }, []);

  return <ProductForm categories={categories} />;
}

const getName = () => screen.getByLabelText('Nome');
const getDescription = () => screen.getByLabelText('Descrição');
const getCategory = () => screen.getByLabelText('Categoria');
const getPrice = () => screen.getByLabelText<HTMLInputElement>('Preço (R$)');
const getStocks = () =>
  within(
    screen.getByRole('group', { name: 'Estoque por tamanho' }),
  ).getAllByRole('textbox');
const getStock = (size: string) => screen.getByLabelText(size);
const getSubmit = () =>
  screen.getByRole('button', { name: /^Cadastra(r produto|ndo\.\.\.)$/ });
const getFailure = () => within(getForm()).getByRole('status');
const getForm = () => screen.getByRole('form', { name: 'Novo produto' });
const getPreview = () =>
  within(screen.getByRole('region', { name: 'Como aparece na loja' }));

const submit = () => userEvent.click(getSubmit());

async function fill() {
  await userEvent.type(getName(), ' Camiseta básica ');
  await userEvent.type(getDescription(), 'De algodão');
  await userEvent.selectOptions(getCategory(), 'Camisetas');
  await userEvent.type(getPrice(), '5990');
  await userEvent.type(getStock('P'), '10');
}

/** O que `fill` digita, como chega ao servidor. */
const FILLED = {
  name: ' Camiseta básica ',
  description: 'De algodão',
  categoryId: SHIRTS.id,
  price: '5990',
  stocks: { P: '10', M: '', G: '', GG: '' },
};

function expectFilled({ categoryId = SHIRTS.id } = {}) {
  expect(getName()).toHaveValue(FILLED.name);
  expect(getDescription()).toHaveValue(FILLED.description);
  expect(getCategory()).toHaveValue(categoryId);
  expect(getPrice()).toHaveValue('59,90');
  expect(getStock('P')).toHaveValue('10');
}

beforeEach(() => {
  history.replaceState(null, '', '/admin/produtos');
  vi.mocked(addProduct).mockResolvedValue({ status: 'success' });
  renderWithToaster(<Screen />);
});

describe('validation', () => {
  it('should point out every missing field, only after the first submit', async () => {
    await userEvent.type(getName(), 'x');
    await userEvent.clear(getName());
    await userEvent.tab();
    const fields = [getName(), getDescription(), getCategory(), getPrice()];
    [...fields, ...getStocks()].forEach((field) => {
      expect(field).toHaveAttribute('aria-invalid', 'false');
      expect(field).not.toHaveAccessibleDescription();
    });

    await submit();

    expect(getName()).toHaveAccessibleDescription(NAME_ERROR);
    expect(getDescription()).toHaveAccessibleDescription(
      'Escreva uma descrição.',
    );
    expect(getCategory()).toHaveAccessibleDescription('Escolha uma categoria.');
    expect(getPrice()).toHaveAccessibleDescription(PRICE_ERROR);
    expect(getStocks()).toHaveLength(4);
    getStocks().forEach((stock) =>
      expect(stock).toHaveAccessibleDescription(STOCKS_ERROR),
    );
    [...fields, ...getStocks()].forEach((field) =>
      expect(field).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(getName()).toHaveFocus();
    expect(addProduct).not.toHaveBeenCalled();
  });

  it('should focus the first invalid field each time', async () => {
    const steps: [() => HTMLElement, () => Promise<unknown>][] = [
      [getName, () => userEvent.type(getName(), 'Camiseta')],
      [getDescription, () => userEvent.type(getDescription(), 'De algodão')],
      [getCategory, () => userEvent.selectOptions(getCategory(), 'Calças')],
      [getPrice, () => userEvent.type(getPrice(), '1')],
      [() => getStock('P'), () => userEvent.type(getStock('GG'), '1')],
    ];

    for (const [getField, fix] of steps) {
      await submit();
      expect(getField()).toHaveFocus();
      expect(addProduct).not.toHaveBeenCalled();

      await fix();
      // O erro sai assim que o campo fica válido, sem outro envio
      expect(getField()).toHaveAttribute('aria-invalid', 'false');
    }

    await submit();
    expect(addProduct).toHaveBeenCalledTimes(1);
  });

  it('should refuse a name and a description with only spaces', async () => {
    await fill();
    await userEvent.clear(getName());
    await userEvent.type(getName(), '   ');
    await userEvent.clear(getDescription());
    await userEvent.type(getDescription(), '  ');

    await submit();

    expect(getName()).toHaveAttribute('aria-invalid', 'true');
    expect(getDescription()).toHaveAttribute('aria-invalid', 'true');
    expect(addProduct).not.toHaveBeenCalled();
  });

  it('should accept 0 as the quantity of a size', async () => {
    await fill();
    await userEvent.clear(getStock('P'));
    await userEvent.type(getStock('M'), '0');

    await submit();

    expect(addProduct).toHaveBeenCalledExactlyOnceWith({
      ...FILLED,
      stocks: { P: '', M: '0', G: '', GG: '' },
    });
  });

  it('should keep only 4 digits in a size, without touching the others', async () => {
    await userEvent.type(getStock('M'), '-1a2.345');
    await userEvent.type(getStock('GG'), '7');

    expect(getStock('M')).toHaveValue('1234');
    expect(getStock('GG')).toHaveValue('7');
    expect(getStock('P')).toHaveValue('');
    expect(getStock('G')).toHaveValue('');
  });
});

describe('sending', () => {
  it('should add the product and be ready for the next one', async () => {
    await fill();

    await submit();

    expect(addProduct).toHaveBeenCalledExactlyOnceWith(FILLED);
    await waitFor(() =>
      expect(getToastTexts()).toEqual(['Camiseta básica foi cadastrado.']),
    );
    await waitFor(() => expect(getName()).toHaveValue(''));
    expect(getDescription()).toHaveValue('');
    expect(getCategory()).toHaveValue('');
    expect(getPrice()).toHaveValue('');
    getStocks().forEach((stock) => expect(stock).toHaveValue(''));
    expect(getName()).toHaveFocus();
    // O formulário vazio não acusa erros de novo
    expect(getName()).toHaveAttribute('aria-invalid', 'false');
    expect(getPreview().getByText('Nome do produto')).toBeInTheDocument();
  });

  it('should also send with Enter', async () => {
    await fill();

    await userEvent.type(getPrice(), '{Enter}');

    expect(addProduct).toHaveBeenCalledExactlyOnceWith(FILLED);
  });

  it('should send once and block changes while waiting', async () => {
    const { promise, resolve } = createDeferred<SaveResult>();
    vi.mocked(addProduct).mockReturnValue(promise);
    await fill();
    await submit();

    await waitFor(() => expect(getSubmit()).toHaveTextContent('Cadastrando'));
    expect(getSubmit()).toHaveAttribute('aria-disabled', 'true');
    // Quem usa o teclado não perde o lugar
    expect(getSubmit()).toHaveFocus();

    await submit();
    await userEvent.type(getName(), 'x{Enter}');
    await userEvent.type(getDescription(), 'x');
    await userEvent.selectOptions(getCategory(), 'Calças');
    await userEvent.type(getPrice(), '1');
    await userEvent.type(getStock('P'), '1');

    expect(addProduct).toHaveBeenCalledTimes(1);
    expectFilled();

    await act(async () => resolve({ status: 'success' }));

    await waitFor(() =>
      expect(getSubmit()).toHaveTextContent('Cadastrar produto'),
    );
    expect(getSubmit()).toHaveAttribute('aria-disabled', 'false');
  });

  it.each([
    [
      'the API fails',
      async (): Promise<SaveResult> => ({
        status: 'failed',
        message: 'Fora do ar',
      }),
      'Fora do ar',
    ],
    ['the site does not answer', () => Promise.reject(new Error()), OFFLINE],
  ])(
    'should keep what was typed when %s, and allow retrying',
    async (_, respond, message) => {
      vi.mocked(addProduct).mockImplementationOnce(respond);
      await fill();

      await submit();

      await waitFor(() => expect(getFailure()).toHaveTextContent(message));
      expectFilled();
      expect(getToasts()).toEqual([]);

      await submit();
      await waitFor(() => expect(getToasts()).toHaveLength(1));
      expect(getFailure()).toBeEmptyDOMElement();
      expect(addProduct).toHaveBeenCalledTimes(2);
      expect(addProduct).toHaveBeenLastCalledWith(FILLED);
    },
  );

  it('should remove the failure when something changes', async () => {
    vi.mocked(addProduct).mockResolvedValue({
      status: 'failed',
      message: 'Fora do ar',
    });
    await fill();
    await submit();
    await waitFor(() => expect(getFailure()).toHaveTextContent('Fora do ar'));

    await userEvent.type(getDescription(), '.');

    expect(getFailure()).toBeEmptyDOMElement();
  });

  it('should keep each refusal of the server until that field changes', async () => {
    vi.mocked(addProduct).mockResolvedValue({
      status: 'invalid',
      errors: { price: PRICE_ERROR, stocks: STOCKS_ERROR },
    });
    await fill();

    await submit();

    await waitFor(() =>
      expect(getPrice()).toHaveAccessibleDescription(PRICE_ERROR),
    );
    expect(getStock('P')).toHaveAccessibleDescription(STOCKS_ERROR);
    expect(getName()).toHaveAttribute('aria-invalid', 'false');
    expect(getPrice()).toHaveFocus();
    expectFilled();
    expect(getToasts()).toEqual([]);

    await userEvent.type(getPrice(), '1');
    expect(getPrice()).toHaveAttribute('aria-invalid', 'false');
    expect(getStock('P')).toHaveAttribute('aria-invalid', 'true');
  });

  it('should ask for another category when the chosen one is gone', async () => {
    vi.mocked(addProduct).mockImplementationOnce(async () => {
      refresh([PANTS]);
      return { status: 'not-found' };
    });
    await fill();

    await submit();

    await waitFor(() =>
      expect(getCategory()).toHaveAccessibleDescription(
        'Essa categoria não existe mais. Escolha outra.',
      ),
    );
    expect(getCategory()).toHaveFocus();
    expectFilled({ categoryId: '' });
    expect(
      screen.queryByRole('option', { name: 'Camisetas' }),
    ).not.toBeInTheDocument();
    expect(getToasts()).toEqual([]);

    // Sem outra escolha, a categoria excluída não é enviada de novo
    await submit();
    expect(getCategory()).toHaveAccessibleDescription('Escolha uma categoria.');
    expect(addProduct).toHaveBeenCalledTimes(1);

    await userEvent.selectOptions(getCategory(), 'Calças');
    expect(getCategory()).toHaveAttribute('aria-invalid', 'false');

    await submit();
    expect(addProduct).toHaveBeenLastCalledWith({
      ...FILLED,
      categoryId: PANTS.id,
    });
  });
});

describe('list below the form', () => {
  // O produto novo é o primeiro da lista, mas só na página 1 e sem busca
  it.each(['?q=azul', '?pagina=2', '?q=azul&pagina=2'])(
    'should go back to the start of the list from %s',
    async (search) => {
      history.replaceState(null, '', `/admin/produtos${search}`);
      await fill();

      await submit();

      await waitFor(() => expect(getToasts()).toHaveLength(1));
      expect(router.push).toHaveBeenCalledExactlyOnceWith('/admin/produtos', {
        scroll: false,
      });
      expect(getName()).toHaveFocus();
    },
  );

  it.each(['/admin/produtos', '/admin/categorias?q=azul'])(
    'should not navigate from %s',
    async (address) => {
      // Durante o envio, outra página pode ter sido aberta
      vi.mocked(addProduct).mockImplementation(async () => {
        history.replaceState(null, '', address);
        return { status: 'success' };
      });
      await fill();

      await submit();

      await waitFor(() => expect(getToasts()).toHaveLength(1));
      expect(router.push).not.toHaveBeenCalled();
    },
  );

  it.each<[SaveResult, () => HTMLElement, string]>([
    [
      { status: 'failed', message: 'Fora do ar' },
      () => getFailure(),
      'Fora do ar',
    ],
    [
      { status: 'invalid', errors: { price: PRICE_ERROR } },
      () => getForm(),
      PRICE_ERROR,
    ],
    [
      { status: 'not-found' },
      () => getForm(),
      'Essa categoria não existe mais. Escolha outra.',
    ],
  ])('should keep the search after %j', async (result, getPlace, message) => {
    history.replaceState(null, '', '/admin/produtos?q=azul');
    vi.mocked(addProduct).mockResolvedValue(result);
    await fill();

    await submit();

    await waitFor(() => expect(getPlace()).toHaveTextContent(message));
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('price', () => {
  /** O valor com `|` no lugar do cursor. */
  function readPrice() {
    const { value, selectionStart, selectionEnd } = getPrice();
    expect(selectionEnd).toBe(selectionStart);
    const caret = selectionStart ?? 0;

    return `${value.slice(0, caret)}|${value.slice(caret)}`;
  }

  /** Digita com o cursor no lugar do `|`. */
  async function typeAt(start: string, keys: string) {
    const caret = start.indexOf('|');
    const digits = start.replace(/\D/g, '');
    if (digits) await userEvent.type(getPrice(), digits);
    expect(getPrice()).toHaveValue(start.replace('|', ''));

    await userEvent.type(getPrice(), keys, {
      initialSelectionStart: caret,
      initialSelectionEnd: caret,
    });
  }

  // Resultados conferidos no Edge
  it.each([
    ['1.2|59,90', '{Backspace}3', '1.3|59,90'],
    ['59,90|', '1', '599,01|'],
    ['|', '0', '|'],
    ['|', '05', '0,05|'],
    ['0,0|5', '3', '0,3|5'],
    ['0,05|', '{Backspace}', '|'],
    ['1.259,|90', '{Backspace}{Backspace}', '125|,90'],
    ['|123.456,78', '9', '|123.456,78'],
    ['123|.456,78', '9', '123|.456,78'],
    ['123.456,78|', '9', '123.456,78|'],
    // Os seguintes só foram conferidos aqui
    ['1.259,|90', '{Backspace}', '1.259|,90'],
    ['59,90|', 'a,.-', '59,90|'],
  ])('should turn %s, with the keys %s, into %s', async (start, keys, end) => {
    await typeAt(start, keys);

    expect(readPrice()).toBe(end);
  });

  it.each([
    ['R$ 1.259,90', '1.259,90'],
    ['12345678', '123.456,78'],
    // Cortar o excesso resultaria em outro preço
    ['123456789', '59,90'],
  ])('should show %s, pasted over 59,90, as %s', async (text, expected) => {
    await userEvent.type(getPrice(), '5990');
    await userEvent.tripleClick(getPrice());

    await userEvent.paste(text);

    expect(getPrice()).toHaveValue(expected);
  });
});

describe('preview', () => {
  it('should follow the name and the price as they are typed', async () => {
    expect(getPreview().getByText('Nome do produto')).toBeInTheDocument();
    expect(getPreview().getByText('R$ 0,00')).toBeInTheDocument();

    await userEvent.type(getName(), 'Camiseta');
    await userEvent.type(getPrice(), '125990');

    expect(getPreview().getByText('Camiseta')).toBeInTheDocument();
    expect(getPreview().getByText('R$ 1.259,90')).toBeInTheDocument();
    expect(getPreview().queryByText('Nome do produto')).not.toBeInTheDocument();
  });

  it('should keep the placeholder for a name with only spaces', async () => {
    await userEvent.type(getName(), '   ');

    expect(getPreview().getByText('Nome do produto')).toBeInTheDocument();
  });
});
