import type { CartItem } from '@/utils/cart';

import type { CartProduct, CartProductResult } from './cart-product';

/** Item do carrinho com os dados atuais da API. Só `available` entra no total. */
export type CartLine = CartItem &
  (
    | { status: 'loading' | 'failed' | 'not-found' }
    | {
        status: 'available' | 'insufficient-stock' | 'sold-out';
        product: CartProduct;
        /** Peças disponíveis no tamanho. */
        stock: number;
      }
  );

export function toCartLine(
  item: CartItem,
  result: CartProductResult | undefined,
): CartLine {
  if (!result) return { ...item, status: 'loading' };
  if (result.status !== 'found') return { ...item, status: result.status };

  const { product } = result;
  const stock =
    product.stocks.find(({ size }) => size === item.size)?.quantity ?? 0;

  if (stock === 0) return { ...item, status: 'sold-out', product, stock };
  if (item.quantity > stock) {
    return { ...item, status: 'insufficient-stock', product, stock };
  }
  return { ...item, status: 'available', product, stock };
}

export function getLineId({ productId, size }: CartItem) {
  return `item-${productId}-${size}`;
}

export function getLineName(line: CartLine) {
  switch (line.status) {
    case 'loading':
      return 'Carregando a peça...';
    case 'failed':
      return 'Peça não carregada';
    case 'not-found':
      return 'Peça indisponível';
    default:
      return line.product.name;
  }
}

/** Identifica a linha: o mesmo produto pode estar em mais de um tamanho. */
export function getLineLabel(line: CartLine) {
  return `${getLineName(line)}, tamanho ${line.size}`;
}

export function formatPieces(count: number) {
  return `${count} ${count === 1 ? 'peça' : 'peças'}`;
}
