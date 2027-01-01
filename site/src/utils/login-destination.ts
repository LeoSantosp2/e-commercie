/** Únicas páginas que podem ser abertas depois do login, além da inicial. */
const DESTINATIONS = ['/finalizar-compra'] as const;

export type LoginDestination = (typeof DESTINATIONS)[number];

export const DESTINATION_PARAM = 'destino';
const REJECTED_SESSION_PARAM = 'sessao';
const REJECTED_SESSION = 'recusada';

/**
 * Aceita qualquer valor, já que ele vem da URL ou de uma Server Action. Fora da
 * lista, não há destino: um link não pode levar para outro site.
 */
export function toLoginDestination(
  value: unknown,
): LoginDestination | undefined {
  return DESTINATIONS.find((destination) => destination === value);
}

/** Endereço de uma tela de acesso, que mantém o destino se houver um. */
export function buildAccessPath(
  path: '/login' | '/cadastro',
  destination?: LoginDestination,
) {
  return destination ? `${path}?${DESTINATION_PARAM}=${destination}` : path;
}

/**
 * Login para quem tem os cookies de uma sessão que a API recusou. A página não
 * pode apagá-los, e sem este aviso o proxy devolveria o usuário ao destino, que
 * o mandaria de novo para o login, sem fim.
 */
export function buildRejectedSessionPath(destination: LoginDestination) {
  return `${buildAccessPath('/login', destination)}&${REJECTED_SESSION_PARAM}=${REJECTED_SESSION}`;
}

export function hasRejectedSession(searchParams: URLSearchParams) {
  return searchParams.get(REJECTED_SESSION_PARAM) === REJECTED_SESSION;
}
