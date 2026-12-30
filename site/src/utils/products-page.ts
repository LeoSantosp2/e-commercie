import 'server-only';

import {
  addMainImages,
  listProducts,
  type ProductFilters,
} from '@/services/products';
import type { ProductWithImage } from '@/types/product';

export interface ProductsPage {
  items: ProductWithImage[];
  /** Total de produtos que atendem aos filtros. */
  total: number;
  /** Página exibida: a última, se a pedida não existir. */
  page: number;
  pageCount: number;
}

export function getPageCount(total: number, pageSize: number) {
  return Math.max(Math.ceil(total / pageSize), 1);
}

/** Uma página de produtos com imagem, do mais recente para o mais antigo. */
export async function getProductsPage(
  filters: ProductFilters,
  requestedPage: number,
  pageSize: number,
): Promise<ProductsPage> {
  const fetchPage = (page: number) =>
    listProducts({ ...filters, skip: (page - 1) * pageSize, limit: pageSize });

  let result = await fetchPage(requestedPage);
  const page = Math.min(requestedPage, getPageCount(result.total, pageSize));

  if (page < requestedPage) result = await fetchPage(page);

  return {
    items: await addMainImages(result.data),
    total: result.total,
    page,
    pageCount: getPageCount(result.total, pageSize),
  };
}
