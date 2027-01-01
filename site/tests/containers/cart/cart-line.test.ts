// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  countPieces,
  getLinesTotal,
  type CartLine,
} from '@/containers/cart/cart-line';

import { uuid } from '../../helpers/factories';

const ITEM = { productId: uuid(1), size: 'M' as const, quantity: 2 };
const PRODUCT = { name: 'Camiseta básica', price: 5990, stocks: [] };

const AVAILABLE: CartLine = {
  ...ITEM,
  status: 'available',
  product: PRODUCT,
  stock: 5,
};

describe('getLinesTotal', () => {
  it('should be zero without lines', () => {
    expect(getLinesTotal([])).toBe(0);
  });

  it('should multiply each price by the quantity', () => {
    const other: CartLine = {
      ...AVAILABLE,
      quantity: 1,
      product: { ...PRODUCT, price: 12990 },
    };

    expect(getLinesTotal([AVAILABLE, other])).toBe(24970);
  });

  it('should leave out what cannot be bought', () => {
    const lines: CartLine[] = [
      AVAILABLE,
      { ...AVAILABLE, status: 'sold-out', stock: 0 },
      { ...AVAILABLE, status: 'insufficient-stock', stock: 1 },
      { ...ITEM, status: 'not-found' },
    ];

    expect(getLinesTotal(lines)).toBe(11980);
  });

  it.each(['loading', 'failed'] as const)(
    'should be unknown while a line is "%s"',
    (status) => {
      expect(getLinesTotal([AVAILABLE, { ...ITEM, status }])).toBeUndefined();
    },
  );
});

describe('countPieces', () => {
  it('should add up the quantities', () => {
    expect(countPieces([])).toBe(0);
    expect(countPieces([ITEM, { ...ITEM, quantity: 3 }])).toBe(5);
  });
});
