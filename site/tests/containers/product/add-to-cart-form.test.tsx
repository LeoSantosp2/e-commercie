import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AddToCartForm } from '@/containers/product/add-to-cart-form';
import type { Stock } from '@/types/product';

import { blockStorage, getStoredCart } from '../../helpers/cart';
import { buildProduct, uuid } from '../../helpers/factories';
import {
  getToasts,
  getToastTexts,
  renderWithToaster,
} from '../../helpers/toast';

const STOCKS: Stock[] = [
  { size: 'P', quantity: 0 },
  { size: 'M', quantity: 2 },
  { size: 'G', quantity: 1 },
];

const renderForm = (stocks = STOCKS) =>
  renderWithToaster(<AddToCartForm product={buildProduct({ stocks })} />);
const getSize = (name: string) => screen.getByRole('radio', { name });
const getCartLink = () =>
  within(getToasts()[0]).getByRole('link', { name: 'Ver carrinho' });
const add = () =>
  userEvent.click(
    screen.getByRole('button', { name: 'Adicionar ao carrinho' }),
  );

describe('AddToCartForm', () => {
  it('should enable only the sizes with stock', () => {
    renderForm();

    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(getSize('Tamanho P, esgotado')).toBeDisabled();
    expect(getSize('Tamanho M')).toBeEnabled();
    expect(getSize('Tamanho G')).toBeEnabled();
    // Tamanho sem registro de estoque
    expect(getSize('Tamanho GG, esgotado')).toBeDisabled();
  });

  it('should ask for a size before adding', async () => {
    renderForm();

    await add();

    const message = 'Escolha um tamanho antes de adicionar.';
    expect(screen.getByRole('status')).toHaveTextContent(message);
    expect(
      screen.getByRole('group', { name: 'Tamanho' }),
    ).toHaveAccessibleDescription(message);
    expect(getStoredCart()).toBeNull();
    expect(getToasts()).toEqual([]);

    await userEvent.click(getSize('Tamanho M'));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('should save the chosen size and lead to the cart', async () => {
    renderForm();

    await userEvent.click(getSize('Tamanho M'));
    await add();

    expect(getStoredCart()).toEqual([
      { productId: uuid(1), size: 'M', quantity: 1 },
    ]);
    expect(getToasts()).toHaveLength(1);
    expect(getToasts()[0]).toHaveTextContent(
      /^Camiseta básica, tamanho M, está no carrinho\.\s*Ver carrinho$/,
    );
    expect(getCartLink()).toHaveAttribute('href', '/carrinho');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('should close the toast when leaving for the cart', async () => {
    renderForm();
    await userEvent.click(getSize('Tamanho M'));
    await add();
    // O jsdom não navega
    const preventNavigation = (event: Event) => event.preventDefault();
    document.addEventListener('click', preventNavigation, true);

    await userEvent.click(getCartLink());

    document.removeEventListener('click', preventNavigation, true);
    expect(getToasts()).toEqual([]);
  });

  it('should stop at the stock of the size', async () => {
    renderForm();
    await userEvent.click(getSize('Tamanho M'));

    await add();
    await add();
    // O aviso novo substitui o anterior, com a quantidade antiga
    expect(getToasts()).toHaveLength(1);
    expect(getToasts()[0]).toHaveTextContent(
      'Camiseta básica, tamanho M, está no carrinho (2 peças).',
    );
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    await add();
    expect(getToasts()).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Seu carrinho já tem todas as peças disponíveis no tamanho M.',
    );
    expect(
      within(screen.getByRole('status')).getByRole('link', {
        name: 'Ver carrinho',
      }),
    ).toHaveAttribute('href', '/carrinho');
    expect(getStoredCart()).toEqual([
      { productId: uuid(1), size: 'M', quantity: 2 },
    ]);
  });

  it('should work with the keyboard', async () => {
    renderForm();

    act(() => getSize('Tamanho G').focus());
    await userEvent.keyboard(' {Enter}');

    expect(getStoredCart()).toEqual([
      { productId: uuid(1), size: 'G', quantity: 1 },
    ]);
  });

  it('should say that nothing was added when the browser does not save', async () => {
    renderForm();
    await userEvent.click(getSize('Tamanho M'));
    blockStorage('setItem');

    await add();

    expect(screen.getByRole('status')).toHaveTextContent(
      'Não foi possível salvar o carrinho neste navegador. Nada foi adicionado.',
    );
    expect(getToastTexts()).toEqual([]);
    expect(
      screen.queryByRole('link', { name: 'Ver carrinho' }),
    ).not.toBeInTheDocument();
  });

  it('should replace the error with the toast when a retry works', async () => {
    renderForm();
    await userEvent.click(getSize('Tamanho M'));
    blockStorage('setItem');
    await add();
    expect(screen.getByRole('status')).not.toBeEmptyDOMElement();
    vi.restoreAllMocks();

    await add();

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(getToasts()).toHaveLength(1);
  });

  it('should block a product without any stock', () => {
    renderForm([{ size: 'P', quantity: 0 }]);

    expect(screen.getByRole('button', { name: 'Esgotado' })).toBeDisabled();
    screen
      .getAllByRole('radio')
      .forEach((radio) => expect(radio).toBeDisabled());
  });
});
