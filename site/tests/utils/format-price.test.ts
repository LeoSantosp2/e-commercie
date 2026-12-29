import { describe, expect, it } from 'vitest';

import { formatAmount, formatPrice } from '@/utils/format-price';

describe('formatAmount', () => {
  it.each([
    [5990, '59,90'],
    [1, '0,01'],
    [10, '0,10'],
    [10000, '100,00'],
    [99999999, '999.999,99'],
  ])(
    'should format %i cents as %s, without the currency',
    (cents, expected) => {
      expect(formatAmount(cents)).toBe(expected);
    },
  );
});

describe('formatPrice', () => {
  // O Intl separa o símbolo com um espaço que não quebra a linha (U+00A0)
  it.each([
    [5990, 'R$\u00a059,90'],
    [1, 'R$\u00a00,01'],
    [0, 'R$\u00a00,00'],
    [10000, 'R$\u00a0100,00'],
    [123456789, 'R$\u00a01.234.567,89'],
  ])('should format %i cents as %s', (cents, expected) => {
    expect(formatPrice(cents)).toBe(expected);
  });
});
