import { describe, expect, it, vi } from 'vitest';

import {
  addToCart,
  countCartPieces,
  readCart,
  removeFromCart,
  restoreToCart,
  setCartQuantity,
  subscribeToCart,
  type CartItem,
} from '@/utils/cart';

import { blockStorage, getStoredCart, storeCart } from '../helpers/cart';
import { uuid } from '../helpers/factories';

const SHIRT: CartItem = { productId: uuid(1), size: 'M', quantity: 2 };
const PANTS: CartItem = { productId: uuid(2), size: 'G', quantity: 1 };
const COAT: CartItem = { productId: uuid(3), size: 'P', quantity: 1 };

describe('readCart', () => {
  it('should be empty when nothing was saved', () => {
    expect(readCart()).toEqual([]);
  });

  it('should return the saved items in order', () => {
    storeCart([SHIRT, PANTS]);

    expect(readCart()).toEqual([SHIRT, PANTS]);
  });

  it.each(['{', '', 'null', '{}', '"texto"', '42'])(
    'should be empty when the storage holds %j',
    (text) => {
      localStorage.setItem('cart', text);

      expect(readCart()).toEqual([]);
    },
  );

  it.each([
    ['null', null],
    ['a text', 'x'],
    ['an id that is not a UUID', { ...SHIRT, productId: '../admin' }],
    ['a missing id', { size: 'M', quantity: 1 }],
    ['an unknown size', { ...SHIRT, size: 'XG' }],
    ['quantity zero', { ...SHIRT, quantity: 0 }],
    ['a negative quantity', { ...SHIRT, quantity: -1 }],
    ['a fractional quantity', { ...SHIRT, quantity: 1.5 }],
    ['a text quantity', { ...SHIRT, quantity: '2' }],
    ['a quantity that is too large', { ...SHIRT, quantity: 1e20 }],
  ])('should drop only the invalid item: %s', (_, invalid) => {
    storeCart([invalid, PANTS]);

    expect(readCart()).toEqual([PANTS]);
  });

  it('should merge repeated items but keep sizes apart', () => {
    storeCart([
      SHIRT,
      PANTS,
      { ...SHIRT, quantity: 3 },
      { ...SHIRT, size: 'G' },
    ]);

    expect(readCart()).toEqual([
      { ...SHIRT, quantity: 5 },
      PANTS,
      { ...SHIRT, size: 'G' },
    ]);
  });

  it('should ignore unknown fields, such as an outdated price', () => {
    storeCart([{ ...SHIRT, price: 1 }]);

    expect(readCart()).toEqual([SHIRT]);
  });

  it('should return the same list until the storage changes', () => {
    storeCart([SHIRT]);
    const first = readCart();

    expect(readCart()).toBe(first);

    storeCart([PANTS]);
    expect(readCart()).toEqual([PANTS]);
  });

  it('should be empty when the storage is blocked', () => {
    storeCart([SHIRT]);
    blockStorage('getItem');

    expect(readCart()).toEqual([]);
  });
});

describe('countCartPieces', () => {
  it('should add up the quantities', () => {
    expect(countCartPieces()).toBe(0);

    storeCart([SHIRT, PANTS]);

    expect(countCartPieces()).toBe(3);
  });
});

describe('addToCart', () => {
  it('should add a new item at the end with one piece', () => {
    storeCart([PANTS]);

    expect(addToCart(uuid(1), 'M', 5)).toEqual({
      status: 'added',
      quantity: 1,
    });
    expect(getStoredCart()).toEqual([PANTS, { ...SHIRT, quantity: 1 }]);
  });

  it('should increase an existing item up to the stock, without moving it', () => {
    storeCart([SHIRT, PANTS]);

    expect(addToCart(uuid(1), 'M', 3)).toEqual({
      status: 'added',
      quantity: 3,
    });
    expect(getStoredCart()).toEqual([{ ...SHIRT, quantity: 3 }, PANTS]);
  });

  it('should keep another size of the same product as a separate item', () => {
    storeCart([SHIRT]);

    addToCart(uuid(1), 'P', 5);

    expect(getStoredCart()).toEqual([
      SHIRT,
      { productId: uuid(1), size: 'P', quantity: 1 },
    ]);
  });

  it('should not exceed the stock', () => {
    storeCart([SHIRT]);

    expect(addToCart(uuid(1), 'M', 2)).toEqual({ status: 'limit-reached' });
    expect(getStoredCart()).toEqual([SHIRT]);
  });

  it('should not add a size without stock', () => {
    expect(addToCart(uuid(1), 'M', 0)).toEqual({ status: 'limit-reached' });
    expect(getStoredCart()).toBeNull();
  });

  it('should report when the browser does not save', () => {
    blockStorage('setItem');

    expect(addToCart(uuid(1), 'M', 5)).toEqual({ status: 'not-saved' });
    expect(readCart()).toEqual([]);
  });
});

describe('setCartQuantity', () => {
  it('should change only the item with the same product and size', () => {
    const otherSize: CartItem = { ...SHIRT, size: 'G' };
    storeCart([SHIRT, otherSize, PANTS]);

    expect(setCartQuantity(SHIRT, 7)).toBe(true);
    expect(getStoredCart()).toEqual([
      { ...SHIRT, quantity: 7 },
      otherSize,
      PANTS,
    ]);
  });

  it('should return false and keep the cart when it cannot save', () => {
    storeCart([SHIRT]);
    blockStorage('setItem');

    expect(setCartQuantity(SHIRT, 7)).toBe(false);
    expect(readCart()).toEqual([SHIRT]);
  });
});

describe('removeFromCart', () => {
  it('should remove only the item with the same product and size', () => {
    const otherSize: CartItem = { ...SHIRT, size: 'G' };
    storeCart([SHIRT, otherSize, PANTS]);

    expect(removeFromCart(SHIRT)).toBe(true);
    expect(getStoredCart()).toEqual([otherSize, PANTS]);
  });

  it('should return false and keep the cart when it cannot save', () => {
    storeCart([SHIRT]);
    blockStorage('setItem');

    expect(removeFromCart(SHIRT)).toBe(false);
    expect(readCart()).toEqual([SHIRT]);
  });
});

describe('restoreToCart', () => {
  it.each([
    [0, [COAT, SHIRT, PANTS]],
    [1, [SHIRT, COAT, PANTS]],
    [2, [SHIRT, PANTS, COAT]],
  ])('should put the item back at position %i', (index, expected) => {
    storeCart([SHIRT, PANTS]);

    expect(restoreToCart(COAT, index)).toBe(true);
    expect(getStoredCart()).toEqual(expected);
  });

  it('should save only the id, size and quantity', () => {
    const line = { ...SHIRT, status: 'available', product: { price: 5990 } };

    restoreToCart(line, 0);

    expect(getStoredCart()).toEqual([SHIRT]);
  });

  it('should return false and keep the cart when it cannot save', () => {
    storeCart([PANTS]);
    blockStorage('setItem');

    expect(restoreToCart(SHIRT, 0)).toBe(false);
    expect(readCart()).toEqual([PANTS]);
  });
});

describe('subscribeToCart', () => {
  it('should notify changes from this tab and from other tabs', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeToCart(onChange);

    addToCart(uuid(1), 'M', 5);
    expect(onChange).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new StorageEvent('storage', { key: 'cart' }));
    expect(onChange).toHaveBeenCalledTimes(2);

    unsubscribe();
    addToCart(uuid(1), 'M', 5);
    window.dispatchEvent(new StorageEvent('storage', { key: 'cart' }));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('should not notify when nothing was saved', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeToCart(onChange);
    blockStorage('setItem');

    addToCart(uuid(1), 'M', 5);

    expect(onChange).not.toHaveBeenCalled();
    unsubscribe();
  });
});
