import 'server-only';

import {
  addMainImages,
  listAllProducts,
  listProducts,
  type ProductFilters,
} from '@/services/products';
import type { ProductWithImage } from '@/types/product';
import { normalizeText } from '@/utils/normalize-text';

import { PRICE_RANGES, type Filters } from './filters';

const PAGE_SIZE = 12;

export interface ProductsPage {
  items: ProductWithImage[];
  /** Total de peças que atendem aos filtros. */
  total: number;
  /** Página exibida: a última, se a pedida não existir. */
  page: number;
  pageCount: number;
}

function getPageCount(total: number) {
  return Math.max(Math.ceil(total / PAGE_SIZE), 1);
}

/** Tamanho e preço: filtros aplicados pela própria API. */
function toApiFilters(categoryId: string, filters: Filters): ProductFilters {
  const range = PRICE_RANGES.find(({ value }) => value === filters.price);

  return {
    categoryId,
    size: filters.size || undefined,
    minPrice: range?.minPrice,
    maxPrice: range?.maxPrice,
  };
}

/** Sem busca nem ordenação, a própria API pagina. */
async function getApiPage(apiFilters: ProductFilters, page: number) {
  const fetchPage = (number: number) =>
    listProducts({
      ...apiFilters,
      skip: (number - 1) * PAGE_SIZE,
      limit: PAGE_SIZE,
    });

  const result = await fetchPage(page);
  const lastPage = getPageCount(result.total);

  if (page <= lastPage) return { ...result, page };

  return { ...(await fetchPage(lastPage)), page: lastPage };
}

/**
 * A API não ordena, e a busca dela diferencia acentos ("calca" não acha
 * "Calça"). Para o resultado valer para todas as páginas, os produtos que
 * passam pelos filtros da API são todos buscados antes.
 */
async function getSearchedPage(
  apiFilters: ProductFilters,
  { query, sort, page: requestedPage }: Filters,
) {
  const search = normalizeText(query);
  const products = await listAllProducts(apiFilters);
  const matches = products.filter(({ name }) =>
    normalizeText(name).includes(search),
  );

  if (sort === 'menor-preco') matches.sort((a, b) => a.price - b.price);
  if (sort === 'maior-preco') matches.sort((a, b) => b.price - a.price);

  const page = Math.min(requestedPage, getPageCount(matches.length));
  const start = (page - 1) * PAGE_SIZE;

  return {
    data: matches.slice(start, start + PAGE_SIZE),
    total: matches.length,
    page,
  };
}

export async function getProducts(
  categoryId: string,
  filters: Filters,
): Promise<ProductsPage> {
  const apiFilters = toApiFilters(categoryId, filters);
  const { data, total, page } =
    filters.query || filters.sort
      ? await getSearchedPage(apiFilters, filters)
      : await getApiPage(apiFilters, filters.page);

  return {
    items: await addMainImages(data),
    total,
    page,
    pageCount: getPageCount(total),
  };
}
