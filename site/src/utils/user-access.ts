import 'server-only';

import { redirect } from 'next/navigation';

import { ApiError } from '@/services/api';

import { isUuid } from './is-uuid';
import { buildAccessPath, type LoginDestination } from './login-destination';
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
 * O usuário logado, seja ele cliente ou funcionário, ou `null` para visitantes.
 * A sessão não é confirmada: isso acontece na chamada seguinte à API. Falha se o
 * proxy não conseguiu renovar a sessão, que ainda pode ser válida.
 */
export async function loadUser() {
  if (!(await hasSession())) return null;

  const accessToken = await getAccessToken();
  if (!accessToken) {
    throw new ApiError(
      503,
      'Não foi possível confirmar sua sessão. Tente novamente mais tarde.',
    );
  }

  const id = readUserId(accessToken);

  return id ? { id, accessToken } : null;
}

/**
 * Obrigatório em toda página e Server Action de quem está logado na loja, antes
 * de qualquer outra coisa. Visitantes vão para o login, que depois abre
 * `destination` ou, sem ele, a página inicial.
 */
export async function requireUser(destination?: LoginDestination) {
  const user = await loadUser();
  if (!user) redirect(buildAccessPath('/login', destination));

  return user;
}
