import { describe, expect, it } from 'vitest';

import { isSoldOut } from '@/utils/is-sold-out';

import { buildProduct } from '../helpers/factories';

describe('isSoldOut', () => {
  it('should be false when at least one size has stock', () => {
    const product = buildProduct({
      stocks: [
        { size: 'P', quantity: 0 },
        { size: 'GG', quantity: 1 },
      ],
    });

    expect(isSoldOut(product)).toBe(false);
  });

  it('should be true when every size is out of stock', () => {
    const product = buildProduct({
      stocks: [
        { size: 'P', quantity: 0 },
        { size: 'M', quantity: 0 },
      ],
    });

    expect(isSoldOut(product)).toBe(true);
  });

  it('should be true when no size is registered', () => {
    expect(isSoldOut(buildProduct({ stocks: [] }))).toBe(true);
  });
});
