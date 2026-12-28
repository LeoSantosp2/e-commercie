'use server';

import { ApiError } from '@/services/api';
import { getMainImage, getProduct } from '@/services/products';
import { isUuid } from '@/utils/is-uuid';

import { MAX_IDS_PER_REQUEST, type CartProductResult } from './cart-product';

async function getCartProduct(id: string): Promise<CartProductResult> {
  try {
    const [{ name, price, stocks }, image] = await Promise.all([
      getProduct(id),
      getMainImage(id),
    ]);

    return {
      id,
      status: 'found',
      product: {
        name,
        price,
        stocks,
        image: image && { storageKey: image.storageKey },
      },
    };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 404) return { id, status: 'not-found' };

    console.error('Falha ao carregar um produto do carrinho:', error);

    return { id, status: 'failed' };
  }
}

/**
 * Dados atuais dos produtos do carrinho, que só o navegador conhece. Qualquer
 * pessoa pode chamar esta função com qualquer valor: uma entrada inválida ou
 * grande demais não chega à API e devolve uma lista vazia.
 */
export async function getCartProducts(
  ids: unknown,
): Promise<CartProductResult[]> {
  if (!Array.isArray(ids) || ids.length > MAX_IDS_PER_REQUEST) return [];
  if (!ids.every(isUuid)) return [];

  return Promise.all([...new Set(ids)].map(getCartProduct));
}
