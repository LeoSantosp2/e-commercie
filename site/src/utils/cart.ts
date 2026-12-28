import type { Size } from '@/types/product';

import { isUuid } from './is-uuid';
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
    isUuid(productId) &&
    SIZES.some((option) => option === size) &&
    Number.isSafeInteger(quantity) &&
    Number(quantity) > 0
  );
}

export function isSameItem(
  a: Omit<CartItem, 'quantity'>,
  b: Omit<CartItem, 'quantity'>,
) {
  return a.productId === b.productId && a.size === b.size;
}

/** Ignora itens inválidos e soma os repetidos. */
function parseCart(text: string): CartItem[] {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];

  const items: CartItem[] = [];
  for (const { productId, size, quantity } of value.filter(isCartItem)) {
    const existing = items.find((item) =>
      isSameItem(item, { productId, size }),
    );
    if (existing) existing.quantity += quantity;
    else items.push({ productId, size, quantity });
  }
  return items;
}

let lastText: string | null = null;
let lastItems: CartItem[] = [];

/**
 * Sem acesso ao armazenamento, fica vazio. Devolve a mesma lista enquanto nada
 * muda, como exige o `useSyncExternalStore`: não a altere.
 */
export function readCart(): CartItem[] {
  let text: string | null = null;
  try {
    text = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Armazenamento bloqueado
  }
  if (text !== lastText) {
    lastText = text;
    lastItems = text === null ? [] : parseCart(text);
  }
  return lastItems;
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
  const index = items.findIndex((item) =>
    isSameItem(item, { productId, size }),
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

/** Não confere o estoque. Devolve `false` se o navegador não salvar. */
export function setCartQuantity(target: CartItem, quantity: number): boolean {
  return saveCart(
    readCart().map((item) =>
      isSameItem(item, target) ? { ...item, quantity } : item,
    ),
  );
}

/** Devolve `false` se o navegador não salvar. */
export function removeFromCart(target: CartItem): boolean {
  return saveCart(readCart().filter((item) => !isSameItem(item, target)));
}

/** Devolve um item removido à posição que ocupava. */
export function restoreToCart(
  { productId, size, quantity }: CartItem,
  index: number,
): boolean {
  const items = [...readCart()];
  items.splice(index, 0, { productId, size, quantity });
  return saveCart(items);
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
