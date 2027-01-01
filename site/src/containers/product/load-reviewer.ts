import 'server-only';

import { ApiError } from '@/services/api';
import { findCustomer } from '@/services/customers';
import { logFailure } from '@/utils/log-failure';
import {
  buildAccessPath,
  buildRejectedSessionPath,
} from '@/utils/login-destination';
import { loadUser } from '@/utils/user-access';

export type Reviewer =
  | { status: 'customer'; id: string }
  /** `loginPath` traz de volta para o produto. */
  | { status: 'visitor'; loginPath: string }
  /** Funcionário que não é cliente: a API não aceita a avaliação dele. */
  | { status: 'not-customer' }
  /** Há uma sessão, mas a API não pôde confirmá-la. */
  | { status: 'unavailable' };

/**
 * Quem está vendo o produto e se pode avaliar. Nunca redireciona nem falha por
 * causa da API: a página é aberta a todos.
 */
export async function loadReviewer(productId: string): Promise<Reviewer> {
  const destination = `/produto/${productId}` as const;

  try {
    const user = await loadUser();
    if (!user) {
      return {
        status: 'visitor',
        loginPath: buildAccessPath('/login', destination),
      };
    }

    const customer = await findCustomer(user.id, user.accessToken);

    return customer
      ? { status: 'customer', id: user.id }
      : { status: 'not-customer' };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;

    if (error.status === 401) {
      return {
        status: 'visitor',
        loginPath: buildRejectedSessionPath(destination),
      };
    }

    logFailure('Falha ao confirmar quem pode avaliar', error);

    return { status: 'unavailable' };
  }
}
