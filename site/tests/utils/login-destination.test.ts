// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  buildAccessPath,
  buildRejectedSessionPath,
  hasRejectedSession,
  toLoginDestination,
} from '@/utils/login-destination';

const CHECKOUT = '/finalizar-compra';

describe('toLoginDestination', () => {
  it('should accept the checkout', () => {
    expect(toLoginDestination(CHECKOUT)).toBe(CHECKOUT);
  });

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
    { value: 1 },
    { value: null },
    { value: undefined },
  ])('should refuse $value', ({ value }) => {
    expect(toLoginDestination(value)).toBeUndefined();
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
    },
  );
});

describe('rejected session', () => {
  it('should be recognized in the address built for it, with the destination', () => {
    const url = new URL(buildRejectedSessionPath(CHECKOUT), 'http://site.test');

    expect(url.pathname).toBe('/login');
    expect(url.searchParams.get('destino')).toBe(CHECKOUT);
    expect(hasRejectedSession(url.searchParams)).toBe(true);
  });

  it.each(['', 'sessao=', 'sessao=outra', 'destino=recusada'])(
    'should not be recognized in "%s"',
    (query) => {
      expect(hasRejectedSession(new URLSearchParams(query))).toBe(false);
    },
  );
});
