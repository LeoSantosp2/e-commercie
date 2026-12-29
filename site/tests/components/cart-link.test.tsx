import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CartLink } from '@/components/cart-link';
import { addToCart } from '@/utils/cart';

import { storeCart } from '../helpers/cart';
import { uuid } from '../helpers/factories';

describe('CartLink', () => {
  it('should lead to the cart and say that it is empty', () => {
    render(<CartLink />);

    const link = screen.getByRole('link', { name: 'Carrinho vazio' });
    expect(link).toHaveAttribute('href', '/carrinho');
    expect(link.textContent).toBe('');
  });

  it('should show the total of pieces and follow the changes', () => {
    render(<CartLink />);

    act(() => void addToCart(uuid(1), 'M', 5));
    const link = screen.getByRole('link', { name: 'Carrinho, 1 peça' });
    expect(link.textContent).toBe('1');

    act(() => void addToCart(uuid(1), 'M', 5));
    expect(link).toHaveAccessibleName('Carrinho, 2 peças');
    expect(link.textContent).toBe('2');
  });

  it('should update when another tab changes the cart', () => {
    render(<CartLink />);

    act(() => {
      storeCart([{ productId: uuid(1), size: 'M', quantity: 4 }]);
      window.dispatchEvent(new StorageEvent('storage', { key: 'cart' }));
    });

    expect(
      screen.getByRole('link', { name: 'Carrinho, 4 peças' }),
    ).toBeInTheDocument();
  });

  it('should not claim that the cart is empty in the server HTML', () => {
    expect(renderToString(<CartLink />)).toContain('aria-label="Carrinho"');
  });
});
