import type { Size } from '@/types/product';

import { SIZES } from './sizes';

/** Nome, preço e estoque não são guardados: devem ser lidos da API. */
export interface CartItem {
  productId: string;
  size: Size;
  quantity: number;
}

export type AddToCartResult =
  | { status: 'added'; quantity: number }
  | { status: 'limit-reached' }
  | { status: 'not-saved' };

const STORAGE_KEY = 'cart';
/** O evento `storage` só avisa as outras abas; este avisa a própria aba. */
const CHANGE_EVENT = 'cart-change';

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) return false;
  const { productId, size, quantity } = value as Record<string, unknown>;
  return (
    typeof productId === 'string' &&
    productId !== '' &&
    SIZES.some((option) => option === size) &&
    Number.isSafeInteger(quantity) &&
    Number(quantity) > 0
  );
}

/** Itens inválidos são ignorados. Sem acesso ao armazenamento, fica vazio. */
export function readCart(): CartItem[] {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '[]',
    );
    return Array.isArray(value) ? value.filter(isCartItem) : [];
  } catch {
    return [];
  }
}

/** Devolve `false` se o navegador não salvar (bloqueado ou cheio). */
function saveCart(items: CartItem[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return true;
}

/** Total de peças, somando as quantidades. */
export function countCartPieces(): number {
  return readCart().reduce((total, item) => total + item.quantity, 0);
}

/** Adiciona uma peça, sem passar do estoque do tamanho. */
export function addToCart(
  productId: string,
  size: Size,
  stock: number,
): AddToCartResult {
  const items = readCart();
  const index = items.findIndex(
    (item) => item.productId === productId && item.size === size,
  );
  const quantity = (items[index]?.quantity ?? 0) + 1;
  if (quantity > stock) return { status: 'limit-reached' };

  const item = { productId, size, quantity };
  const isSaved = saveCart(
    index === -1
      ? [...items, item]
      : items.map((old, i) => (i === index ? item : old)),
  );
  return isSaved ? { status: 'added', quantity } : { status: 'not-saved' };
}

/** Avisa sobre mudanças feitas nesta e em outras abas. */
export function subscribeToCart(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}
