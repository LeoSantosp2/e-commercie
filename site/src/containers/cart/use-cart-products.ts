import { useEffect, useRef, useState } from 'react';

import type { CartItem } from '@/utils/cart';

import { getCartProducts } from './actions';
import { MAX_IDS_PER_REQUEST, type CartProductResult } from './cart-product';

/** Por id do produto. Sem resultado, o produto ainda está carregando. */
export type CartProductResults = Partial<Record<string, CartProductResult>>;

async function fetchResults(ids: string[]): Promise<CartProductResults> {
  // Se a própria chamada falhar, nenhum id tem resposta
  const results = await getCartProducts(ids).catch(() => []);

  return Object.fromEntries(
    ids.map((id) => [
      id,
      results.find((result) => result.id === id) ?? { id, status: 'failed' },
    ]),
  );
}

/**
 * Busca cada produto uma vez, inclusive os adicionados em outra aba. Mudar a
 * quantidade não busca nada. Como nunca há duas buscas do mesmo produto ao mesmo
 * tempo, a ordem das respostas não importa.
 */
export function useCartProducts(items: CartItem[] = []) {
  const [results, setResults] = useState<CartProductResults>({});
  const requestedIds = useRef(new Set<string>());

  async function load(ids: string[]) {
    const batches = Array.from(
      { length: Math.ceil(ids.length / MAX_IDS_PER_REQUEST) },
      (_, index) =>
        ids.slice(
          index * MAX_IDS_PER_REQUEST,
          (index + 1) * MAX_IDS_PER_REQUEST,
        ),
    );

    await Promise.all(
      batches.map(async (batch) => {
        const loaded = await fetchResults(batch);
        setResults((current) => ({ ...current, ...loaded }));
      }),
    );
  }

  useEffect(() => {
    const newIds = [...new Set(items.map((item) => item.productId))].filter(
      (id) => !requestedIds.current.has(id),
    );
    if (newIds.length === 0) return;

    newIds.forEach((id) => requestedIds.current.add(id));
    void load(newIds);
  }, [items]);

  /** Busca de novo só o que falhou. */
  function retry() {
    return load(
      Object.keys(results).filter((id) => results[id]?.status === 'failed'),
    );
  }

  return { results, retry };
}
