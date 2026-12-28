import type { Product } from '@/types/product';

export function isSoldOut({ stocks }: Product) {
  return !stocks.some((stock) => stock.quantity > 0);
}
