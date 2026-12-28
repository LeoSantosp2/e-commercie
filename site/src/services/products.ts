import 'server-only';

import type { ProductImage } from '@/types/image';
import type { ProductList } from '@/types/product';

import { api } from './api';

interface ListProductsParams {
  skip: number;
  limit: number;
  categoryId?: string;
}

export function listProducts({ skip, limit, categoryId }: ListProductsParams) {
  return api<ProductList>('/products', { query: { skip, limit, categoryId } });
}

/** Ordenadas por posição. */
export function listProductImages(productId: string) {
  return api<ProductImage[]>(
    `/products/${encodeURIComponent(productId)}/images`,
  );
}
