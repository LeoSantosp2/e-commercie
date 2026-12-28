import type { ProductImage } from '@/types/image';
import type { Product } from '@/types/product';

/** Máximo de ids por chamada. Um carrinho maior é buscado em partes. */
export const MAX_IDS_PER_REQUEST = 20;

export interface CartProduct extends Pick<
  Product,
  'name' | 'price' | 'stocks'
> {
  image?: Pick<ProductImage, 'storageKey'>;
}

/** `not-found`: o produto não existe mais. `failed`: não foi possível saber. */
export type CartProductResult =
  | { id: string; status: 'found'; product: CartProduct }
  | { id: string; status: 'not-found' }
  | { id: string; status: 'failed' };
