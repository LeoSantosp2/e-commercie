import { describe, expect, it } from 'vitest';

import {
  buildHref,
  hasFilters,
  parseFilters,
  PRICE_RANGES,
  type Filters,
} from '@/containers/category/filters';

const EMPTY: Filters = { query: '', size: '', price: '', sort: '', page: 1 };
const FULL: Filters = {
  query: 'calça & cia',
  size: 'GG',
  price: 'ate-100',
  sort: 'menor-preco',
  page: 3,
};

describe('parseFilters', () => {
  it('should use the defaults when the URL has no filters', () => {
    expect(parseFilters({})).toEqual(EMPTY);
  });

  it('should read every filter', () => {
    expect(
      parseFilters({
        q: '  calça & cia ',
        tamanho: 'GG',
        preco: 'ate-100',
        ordem: 'menor-preco',
        pagina: '3',
      }),
    ).toEqual(FULL);
  });

  it('should ignore unknown options and repeated parameters', () => {
    expect(
      parseFilters({
        q: ['a', 'b'],
        tamanho: 'gg',
        preco: '50',
        ordem: 'nome',
        pagina: ['2', '3'],
      }),
    ).toEqual(EMPTY);
  });

  it.each([
    ['0', 1],
    ['-2', 1],
    ['1.5', 1],
    ['1e3', 1],
    ['abc', 1],
    ['', 1],
    ['007', 7],
    ['99999999999', 1_000_000],
  ])('should read the page %j as %i', (pagina, page) => {
    expect(parseFilters({ pagina }).page).toBe(page);
  });
});

describe('hasFilters', () => {
  it.each([{ query: 'x' }, { size: 'P' }, { price: 'ate-100' }] as const)(
    'should be true for %j',
    (changes) => {
      expect(hasFilters({ ...EMPTY, ...changes })).toBe(true);
    },
  );

  it('should not count the sorting or the page', () => {
    expect(hasFilters({ ...EMPTY, sort: 'menor-preco', page: 2 })).toBe(false);
  });
});

describe('buildHref', () => {
  it('should have no query string without filters', () => {
    expect(buildHref('abc', EMPTY, {})).toBe('/categoria/abc');
  });

  it('should produce an address that parseFilters reads back', () => {
    const url = new URL(
      buildHref('abc', FULL, { page: 3 }),
      'http://site.test',
    );

    expect(url.pathname).toBe('/categoria/abc');
    expect(parseFilters(Object.fromEntries(url.searchParams))).toEqual(FULL);
  });

  it('should go back to the first page when a filter changes', () => {
    expect(buildHref('abc', { ...EMPTY, page: 3 }, { size: 'P' })).toBe(
      '/categoria/abc?tamanho=P',
    );
  });

  it('should drop a filter that was cleared', () => {
    expect(buildHref('abc', { ...EMPTY, size: 'P' }, { size: '' })).toBe(
      '/categoria/abc',
    );
  });
});

describe('PRICE_RANGES', () => {
  it.each([
    [1, 'ate-100'],
    [9999, 'ate-100'],
    [10000, '100-a-200'],
    [19999, '100-a-200'],
    [20000, 'acima-de-200'],
  ])('should place %i cents only in %s', (price, expected) => {
    const ranges = PRICE_RANGES.filter(
      ({ minPrice = 0, maxPrice = Infinity }) =>
        price >= minPrice && price <= maxPrice,
    );

    expect(ranges.map(({ value }) => value)).toEqual([expected]);
  });
});
