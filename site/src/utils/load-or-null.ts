import 'server-only';

import { ApiError } from '@/services/api';

/**
 * Resolve para `null` quando a API falha, para a página exibir um aviso em vez
 * de quebrar. Outros erros são relançados.
 */
export async function loadOrNull<T>(request: Promise<T>, failure: string) {
  try {
    return await request;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;

    console.error(`${failure}:`, error);

    return null;
  }
}
