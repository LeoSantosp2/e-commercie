import { readPage, readText, type SearchParams } from '@/utils/search-params';

export const LIST_PATH = '/admin/produtos';
export const PAGE_SIZE = 8;

/** Estado da lista, guardado na URL. */
export interface ListParams {
  /** Vazia quando não há busca. */
  query: string;
  page: number;
}

/** Valores inválidos na URL são ignorados. */
export function parseListParams(searchParams: SearchParams): ListParams {
  return { query: readText(searchParams, 'q'), page: readPage(searchParams) };
}

export function buildListHref({ query, page }: ListParams) {
  const params = new URLSearchParams();

  if (query) params.set('q', query);
  if (page > 1) params.set('pagina', String(page));

  const search = params.toString();

  return `${LIST_PATH}${search && `?${search}`}`;
}
