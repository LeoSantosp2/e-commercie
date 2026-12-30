import { describe, expect, it } from 'vitest';

import {
  buildListHref,
  parseListParams,
} from '@/containers/admin-products/list-params';
import type { SearchParams } from '@/utils/search-params';

describe('parseListParams', () => {
  it.each<[SearchParams, { query: string; page: number }]>([
    [{}, { query: '', page: 1 }],
    [
      { q: ' azul ', pagina: '3' },
      { query: 'azul', page: 3 },
    ],
    [
      { q: ['a', 'b'], pagina: ['2', '3'] },
      { query: '', page: 1 },
    ],
    [
      { q: ' ', pagina: '-1' },
      { query: '', page: 1 },
    ],
    [{ pagina: '99999999999' }, { query: '', page: 1_000_000 }],
  ])('should read %j as %j', (searchParams, params) => {
    expect(parseListParams(searchParams)).toEqual(params);
  });
});

describe('buildListHref', () => {
  it.each([
    [{ query: '', page: 1 }, '/admin/produtos'],
    [{ query: '', page: 2 }, '/admin/produtos?pagina=2'],
    [{ query: 'azul', page: 1 }, '/admin/produtos?q=azul'],
    [{ query: 'azul', page: 2 }, '/admin/produtos?q=azul&pagina=2'],
  ])('should turn %j into %s', (params, href) => {
    expect(buildListHref(params)).toBe(href);
  });

  it('should escape the search, which is read back as it was', () => {
    const params = { query: 'calça & cia? #1 + 100%', page: 4 };

    const url = new URL(buildListHref(params), 'http://site.test');

    expect(parseListParams(Object.fromEntries(url.searchParams))).toEqual(
      params,
    );
  });
});
