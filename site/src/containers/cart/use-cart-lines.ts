import { useSyncExternalStore } from 'react';

import { readCart, subscribeToCart, type CartItem } from '@/utils/cart';

import { toCartLine } from './cart-line';
import { useCartProducts } from './use-cart-products';

/** O servidor não conhece o carrinho, que fica no navegador. */
const getServerItems = () => undefined;

/** O carrinho com os dados da API. `lines` é `undefined` antes da hidratação. */
export function useCartLines() {
  const items = useSyncExternalStore<CartItem[] | undefined>(
    subscribeToCart,
    readCart,
    getServerItems,
  );
  const { results, retry } = useCartProducts(items);

  return {
    lines: items?.map((item) => toCartLine(item, results[item.productId])),
    retry,
  };
}
