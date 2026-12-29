import { vi } from 'vitest';

/** Grava o carrinho como se viesse de uma visita anterior. */
export function storeCart(items: unknown) {
  localStorage.setItem('cart', JSON.stringify(items));
}

export function getStoredCart(): unknown {
  return JSON.parse(localStorage.getItem('cart') ?? 'null');
}

/** Simula um navegador que bloqueia o armazenamento até o fim do teste. */
export function blockStorage(method: 'getItem' | 'setItem') {
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });
}
