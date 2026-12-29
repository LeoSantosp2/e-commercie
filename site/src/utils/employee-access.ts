import 'server-only';

import { redirect } from 'next/navigation';
import { cache } from 'react';

import { ApiError } from '@/services/api';
import { findEmployee } from '@/services/employees';

import { isUuid } from './is-uuid';
import { getAccessToken, hasSession } from './session';

/**
 * Lê o id sem verificar a assinatura do token. Serve só para montar a chamada à
 * API, que recusa um token adulterado.
 */
function readUserId(accessToken: string) {
  try {
    const payload = Buffer.from(accessToken.split('.')[1], 'base64url');
    const { sub } = JSON.parse(payload.toString());

    return isUuid(sub) ? sub : undefined;
  } catch {
    return undefined;
  }
}

/**
 * O funcionário logado, ou `null` para visitantes e clientes. Falha se a API não
 * puder confirmar. Uma única chamada por página, mesmo que usado várias vezes.
 */
export const loadEmployee = cache(async () => {
  if (!(await hasSession())) return null;

  const accessToken = await getAccessToken();
  // O proxy não conseguiu renovar a sessão, que ainda pode ser válida
  if (!accessToken) {
    throw new ApiError(
      503,
      'Não foi possível confirmar sua sessão. Tente novamente mais tarde.',
    );
  }

  const id = readUserId(accessToken);
  if (!id) return null;

  try {
    return await findEmployee(id, accessToken);
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      return null;
    }

    throw error;
  }
});

/**
 * Obrigatório em toda página e Server Action da administração, antes de
 * qualquer outra coisa. Um layout não basta: ele não é renderizado de novo a
 * cada navegação. Quem não é funcionário vai para o login. Se a API falhar, o
 * erro impede o acesso, e `app/admin/error.tsx` permite tentar de novo.
 */
export async function requireEmployee() {
  const employee = await loadEmployee();
  if (!employee) redirect('/admin/login');

  return employee;
}
