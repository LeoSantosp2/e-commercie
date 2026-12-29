import 'server-only';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { ApiError } from '@/services/api';

import { requireEmployee } from './employee-access';
import type { FormResult } from './form-fields';
import { getAccessToken } from './session';
import { toFormFailure } from './to-form-failure';

export type SaveResult =
  | FormResult
  /** Outro funcionário pode ter excluído a categoria. */
  | { status: 'not-found' };

/**
 * Atualiza a página aberta e descarta as que o navegador guardou da loja. Não
 * deve ser chamada após uma falha da API: a página também falharia, e o que foi
 * digitado se perderia.
 */
export function refreshPages() {
  revalidatePath('/', 'layout');
}

/**
 * Qualquer pessoa pode chamar uma Server Action, então nada roda antes de
 * confirmar o acesso. Quem não é funcionário vai para o login. As falhas da API
 * viram um resultado, para a tela continuar como estava. `fields` são os campos
 * que a validação da API pode recusar.
 */
export async function runAsEmployee<T>(
  operation: (accessToken?: string) => Promise<T>,
  fields: Parameters<typeof toFormFailure>[1],
  failure: string,
) {
  try {
    await requireEmployee();

    return await operation(await getAccessToken());
  } catch (error) {
    if (error instanceof ApiError) {
      // A sessão terminou ou o papel mudou depois da confirmação
      if ([401, 403].includes(error.status)) redirect('/admin/login');

      if (error.status === 404) {
        refreshPages();
        return { status: 'not-found' } as const;
      }
    }

    return toFormFailure(error, fields, failure);
  }
}
