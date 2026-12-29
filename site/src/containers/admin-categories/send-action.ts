import { unstable_rethrow } from 'next/navigation';

import { REQUEST_ERROR } from '@/utils/form-fields';

/** Sem resposta do servidor do site, resolve para uma falha. */
export async function sendAction<T>(request: Promise<T>) {
  try {
    return await request;
  } catch (error) {
    // Um redirecionamento para o login também rejeita a chamada
    unstable_rethrow(error);

    return REQUEST_ERROR;
  }
}
