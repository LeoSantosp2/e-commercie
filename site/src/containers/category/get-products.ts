import 'server-only';

import {
  addMainImages,
  listAllProducts,
  type ProductFilters,
} from '@/services/products';
import {
  getPageCount,
  getProductsPage,
  type ProductsPage,
} from '@/utils/products-page';

import { PRICE_RANGES, type Filters } from './filters';

const PAGE_SIZE = 12;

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

/**
 * A API não ordena. Para a ordem valer para todas as páginas, os produtos que
 * atendem aos filtros são todos buscados antes.
 */
async function getSortedPage(
  apiFilters: ProductFilters,
  { sort, page: requestedPage }: Filters,
): Promise<ProductsPage> {
  const products = await listAllProducts(apiFilters);

  if (sort === 'menor-preco') products.sort((a, b) => a.price - b.price);
  if (sort === 'maior-preco') products.sort((a, b) => b.price - a.price);

  const pageCount = getPageCount(products.length, PAGE_SIZE);
  const page = Math.min(requestedPage, pageCount);
  const start = (page - 1) * PAGE_SIZE;

  return {
    items: await addMainImages(products.slice(start, start + PAGE_SIZE)),
    total: products.length,
    page,
    pageCount,
  };
}

export async function getProducts(
  categoryId: string,
  filters: Filters,
): Promise<ProductsPage> {
  const apiFilters = toApiFilters(categoryId, filters);

  // Sem ordenação, a própria API pagina
  return filters.sort
    ? getSortedPage(apiFilters, filters)
    : getProductsPage(apiFilters, filters.page, PAGE_SIZE);
}
