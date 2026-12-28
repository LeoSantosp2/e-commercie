import type { Metadata } from 'next';

import { CartContainer } from '@/containers/cart';

export const metadata: Metadata = { title: 'Carrinho' };

export default function CartPage() {
  return <CartContainer />;
}
