import 'server-only';

import { notFound } from 'next/navigation';
import { cache } from 'react';

import { ApiError } from '@/services/api';
import { getProduct } from '@/services/products';
import { loadOrNull } from '@/utils/load-or-null';

async function getProductOrNotFound(id: string) {
  try {
    return await getProduct(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();

    throw error;
  }
}

/**
 * Uma única chamada por requisição, para o título e a página. Se o produto não
 * existe, exibe a página 404. `null` indica falha na API.
 */
export const loadProduct = cache((id: string) =>
  loadOrNull(getProductOrNotFound(id), 'Falha ao carregar o produto'),
);
