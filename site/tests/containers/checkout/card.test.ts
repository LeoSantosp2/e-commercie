// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CARD_FIELDS,
  EMPTY_CARD,
  type CardValues,
} from '@/containers/checkout/card';
import { getFormErrors } from '@/utils/form-fields';

const VALID: CardValues = {
  number: '4111 1111 1111 1111',
  holder: 'MARIA SILVA',
  expiry: '12/30',
  cvv: '123',
};

const getErrors = (changes: Partial<CardValues>) =>
  getFormErrors(CARD_FIELDS, { ...VALID, ...changes });

function mask(name: keyof CardValues, text: string) {
  return CARD_FIELDS.find((field) => field.name === name)?.mask?.(text);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 15) });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('masks', () => {
  it.each([
    ['number', '4111', '4111'],
    ['number', '41111', '4111 1'],
    ['number', '4111-1111x11111111', '4111 1111 1111 1111'],
    ['number', '41111111111111112222', '4111 1111 1111 1111'],
    ['expiry', '12', '12'],
    ['expiry', '123', '12/3'],
    ['expiry', '12/3099', '12/30'],
    ['cvv', '12a345', '1234'],
  ] as const)('should turn the %s "%s" into "%s"', (name, text, expected) => {
    expect(mask(name, text)).toBe(expected);
  });
});

describe('validation', () => {
  it('should accept a complete card', () => {
    expect(getErrors({})).toEqual({});
  });

  it('should require every field', () => {
    expect(getFormErrors(CARD_FIELDS, EMPTY_CARD)).toEqual({
      number: 'Confira o número do cartão.',
      holder: 'Digite o nome impresso no cartão.',
      expiry: 'Digite uma validade futura, como 08/30.',
      cvv: 'São 3 ou 4 números.',
    });
  });

  it.each([
    ['with 15 digits', '3782 8224 6310 005'],
    ['with 14 digits', '3056 9309 0259 04'],
  ])('should accept a number %s', (_, number) => {
    expect(getErrors({ number })).toEqual({});
  });

  it.each([
    ['with a wrong digit', '4111 1111 1111 1112'],
    ['with two digits swapped', '1411 1111 1111 1111'],
    ['too short, even if the digits match', '4222 2222 2222 2'],
  ])('should refuse a number %s', (_, number) => {
    expect(getErrors({ number })).toHaveProperty('number');
  });

  it('should refuse a name with only spaces', () => {
    expect(getErrors({ holder: '  ' })).toHaveProperty('holder');
  });

  it.each(['06/26', '07/26', '01/27'])(
    'should accept the expiry %s in June 2026',
    (expiry) => {
      expect(getErrors({ expiry })).toEqual({});
    },
  );

  it.each(['05/26', '12/25', '00/30', '13/30', '12/3', '12'])(
    'should refuse the expiry %s in June 2026',
    (expiry) => {
      expect(getErrors({ expiry })).toHaveProperty('expiry');
    },
  );

  it('should accept the card until the last moment of the month', () => {
    vi.setSystemTime(new Date(2026, 5, 30, 23, 59, 59));
    expect(getErrors({ expiry: '06/26' })).toEqual({});

    vi.setSystemTime(new Date(2026, 6, 1));
    expect(getErrors({ expiry: '06/26' })).toHaveProperty('expiry');
  });

  it('should accept a CVV of 3 or 4 digits', () => {
    expect(getErrors({ cvv: '12' })).toHaveProperty('cvv');
    expect(getErrors({ cvv: '1234' })).toEqual({});
  });
});
