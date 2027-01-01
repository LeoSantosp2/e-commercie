import { isUuid } from './is-uuid';

const CHECKOUT_PATH = '/finalizar-compra';
const PRODUCT_PATH = '/produto/';

/** Únicas páginas que podem ser abertas depois do login, além da inicial. */
export type LoginDestination =
  | typeof CHECKOUT_PATH
  | `${typeof PRODUCT_PATH}${string}`;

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
  if (value === CHECKOUT_PATH) return CHECKOUT_PATH;
  if (typeof value !== 'string' || !value.startsWith(PRODUCT_PATH)) return;

  const id = value.slice(PRODUCT_PATH.length);

  return isUuid(id) ? `${PRODUCT_PATH}${id}` : undefined;
}

/** Quem vem de um produto entra na conta para avaliá-lo. */
export function isProductDestination(destination?: LoginDestination) {
  return destination?.startsWith(PRODUCT_PATH) ?? false;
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
