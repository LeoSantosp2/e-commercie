import { describe, expect, it } from 'vitest';

import { readPage, readText } from '@/utils/search-params';

describe('readText', () => {
  it('should read only the given parameter, without outer spaces', () => {
    expect(readText({ q: '  calça & cia ', nome: 'x' }, 'q')).toBe(
      'calça & cia',
    );
  });

  it.each([{}, { q: undefined }, { q: '  ' }, { q: ['a', 'b'] }])(
    'should be empty for %j',
    (searchParams) => {
      expect(readText(searchParams, 'q')).toBe('');
    },
  );
});

describe('readPage', () => {
  it.each([
    [undefined, 1],
    ['', 1],
    ['0', 1],
    ['-2', 1],
    ['1.5', 1],
    ['1e3', 1],
    ['abc', 1],
    [['2', '3'], 1],
    [' 3 ', 3],
    ['007', 7],
    ['1000000', 1_000_000],
    ['1000001', 1_000_000],
    ['9'.repeat(400), 1_000_000],
  ])('should read %j as %i', (pagina, page) => {
    expect(readPage({ pagina })).toBe(page);
  });
});
