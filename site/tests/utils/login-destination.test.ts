// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  buildAccessPath,
  buildRejectedSessionPath,
  hasRejectedSession,
  isProductDestination,
  toLoginDestination,
} from '@/utils/login-destination';

import {
  FAKE_PRODUCT_DESTINATIONS,
  PRODUCT_DESTINATION,
} from '../helpers/destinations';

const CHECKOUT = '/finalizar-compra';

describe('toLoginDestination', () => {
  it('should accept the checkout', () => {
    expect(toLoginDestination(CHECKOUT)).toBe(CHECKOUT);
  });

  it.each([
    PRODUCT_DESTINATION,
    '/produto/9B2E7C41-5D3A-4F6B-8E1C-2A3B4C5D6E7F',
  ])('should accept the product %s', (value) => {
    expect(toLoginDestination(value)).toBe(value);
  });

  it.each(FAKE_PRODUCT_DESTINATIONS)(
    'should refuse the fake product %j',
    (value) => {
      expect(toLoginDestination(value)).toBeUndefined();
    },
  );

  it.each([
    { value: 'https://site-falso.test' },
    { value: `https://site-falso.test${CHECKOUT}` },
    { value: '//site-falso.test' },
    { value: `/${CHECKOUT}` },
    { value: '/\\site-falso.test' },
    { value: 'javascript:alert(1)' },
    { value: `${CHECKOUT}/` },
    { value: `${CHECKOUT}/x` },
    { value: `${CHECKOUT}?x=1` },
    { value: `${CHECKOUT}-2` },
    { value: '/Finalizar-Compra' },
    { value: ` ${CHECKOUT}` },
    { value: '/perfil' },
    { value: '/' },
    { value: '' },
    // Parâmetro repetido na URL
    { value: [CHECKOUT, CHECKOUT] },
    { value: [CHECKOUT] },
    { value: { toString: () => CHECKOUT } },
    { value: [PRODUCT_DESTINATION] },
    { value: { toString: () => PRODUCT_DESTINATION } },
    { value: 1 },
    { value: null },
    { value: undefined },
  ])('should refuse $value', ({ value }) => {
    expect(toLoginDestination(value)).toBeUndefined();
  });
});

describe('isProductDestination', () => {
  it('should be true only for a product', () => {
    expect(isProductDestination(PRODUCT_DESTINATION)).toBe(true);
    expect(isProductDestination(CHECKOUT)).toBe(false);
    expect(isProductDestination(undefined)).toBe(false);
  });
});

describe('buildAccessPath', () => {
  it.each(['/login', '/cadastro'] as const)(
    'should keep the destination in %s only if there is one',
    (path) => {
      expect(buildAccessPath(path)).toBe(path);
      expect(buildAccessPath(path, CHECKOUT)).toBe(
        `${path}?destino=/finalizar-compra`,
      );
      expect(buildAccessPath(path, PRODUCT_DESTINATION)).toBe(
        `${path}?destino=${PRODUCT_DESTINATION}`,
      );
    },
  );
});

describe('rejected session', () => {
  it.each([CHECKOUT, PRODUCT_DESTINATION] as const)(
    'should be recognized in the address built for it, with the destination %s',
    (destination) => {
      const url = new URL(
        buildRejectedSessionPath(destination),
        'http://site.test',
      );

      expect(url.pathname).toBe('/login');
      expect(url.searchParams.get('destino')).toBe(destination);
      expect(hasRejectedSession(url.searchParams)).toBe(true);
    },
  );

  it.each(['', 'sessao=', 'sessao=outra', 'destino=recusada'])(
    'should not be recognized in "%s"',
    (query) => {
      expect(hasRejectedSession(new URLSearchParams(query))).toBe(false);
    },
  );
});
