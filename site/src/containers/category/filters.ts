import type { Size } from '@/types/product';

export const SIZES: Size[] = ['P', 'M', 'G', 'GG'];

interface PriceRange {
  value: string;
  label: string;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Limites em centavos, inclusivos como na API. Cada faixa termina um centavo
 * antes da seguinte, para nenhum preço aparecer em duas.
 */
export const PRICE_RANGES: PriceRange[] = [
  { value: 'ate-100', label: 'Até R$ 100', maxPrice: 9999 },
  {
    value: '100-a-200',
    label: 'De R$ 100 a R$ 200',
    minPrice: 10000,
    maxPrice: 19999,
  },
  { value: 'acima-de-200', label: 'Acima de R$ 200', minPrice: 20000 },
];

export const SORT_OPTIONS = [
  { value: '', label: 'Mais recentes' },
  { value: 'menor-preco', label: 'Menor preço' },
  { value: 'maior-preco', label: 'Maior preço' },
];

/** Estado da página, guardado na URL. Texto vazio significa "sem filtro". */
export interface Filters {
  query: string;
  size: Size | '';
  price: string;
  sort: string;
  page: number;
}

export type SearchParams = Record<string, string | string[] | undefined>;

const MAX_PAGE = 1_000_000;

/** Valores inválidos na URL são ignorados. */
export function parseFilters(searchParams: SearchParams): Filters {
  const read = (name: string) => {
    const value = searchParams[name];

    return typeof value === 'string' ? value.trim() : '';
  };

  const readOption = <T extends string>(name: string, options: T[]) => {
    const value = read(name);

    return options.find((option) => option === value) ?? '';
  };

  const page = read('pagina');

  return {
    query: read('q'),
    size: readOption('tamanho', SIZES),
    price: readOption(
      'preco',
      PRICE_RANGES.map(({ value }) => value),
    ),
    sort: readOption(
      'ordem',
      SORT_OPTIONS.map(({ value }) => value),
    ),
    page: /^\d+$/.test(page)
      ? Math.min(Math.max(Number(page), 1), MAX_PAGE)
      : 1,
  };
}

/** Indica se algum filtro esconde peças. A ordenação não conta. */
export function hasFilters({ query, size, price }: Filters) {
  return Boolean(query || size || price);
}

/** Endereço da categoria com os filtros. Mudar um filtro volta à página 1. */
export function buildHref(
  categoryId: string,
  filters: Filters,
  changes: Partial<Filters>,
) {
  const { query, size, price, sort, page } = {
    ...filters,
    page: 1,
    ...changes,
  };
  const params = new URLSearchParams();

  if (query) params.set('q', query);
  if (size) params.set('tamanho', size);
  if (price) params.set('preco', price);
  if (sort) params.set('ordem', sort);
  if (page > 1) params.set('pagina', String(page));

  const search = params.toString();

  return `/categoria/${categoryId}${search && `?${search}`}`;
}
