import 'server-only';

import {
  addMainImages,
  listAllProducts,
  listProducts,
  type ProductFilters,
} from '@/services/products';
import type { ProductWithImage } from '@/types/product';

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

/** Filtros aplicados pela própria API. */
function toApiFilters(categoryId: string, filters: Filters): ProductFilters {
  const range = PRICE_RANGES.find(({ value }) => value === filters.price);

  return {
    categoryId,
    name: filters.query || undefined,
    size: filters.size || undefined,
    minPrice: range?.minPrice,
    maxPrice: range?.maxPrice,
  };
}

/** Sem ordenação, a própria API pagina. */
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
 * A API não ordena. Para a ordem valer para todas as páginas, os produtos que
 * atendem aos filtros são todos buscados antes.
 */
async function getSortedPage(
  apiFilters: ProductFilters,
  { sort, page: requestedPage }: Filters,
) {
  const products = await listAllProducts(apiFilters);

  if (sort === 'menor-preco') products.sort((a, b) => a.price - b.price);
  if (sort === 'maior-preco') products.sort((a, b) => b.price - a.price);

  const page = Math.min(requestedPage, getPageCount(products.length));
  const start = (page - 1) * PAGE_SIZE;

  return {
    data: products.slice(start, start + PAGE_SIZE),
    total: products.length,
    page,
  };
}

export async function getProducts(
  categoryId: string,
  filters: Filters,
): Promise<ProductsPage> {
  const apiFilters = toApiFilters(categoryId, filters);
  const { data, total, page } = filters.sort
    ? await getSortedPage(apiFilters, filters)
    : await getApiPage(apiFilters, filters.page);

  return {
    items: await addMainImages(data),
    total,
    page,
    pageCount: getPageCount(total),
  };
}
