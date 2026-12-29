import 'server-only';

import { cookies } from 'next/headers';

import type { AuthTokens } from '@/types/auth';

import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  toSessionCookies,
} from './session-cookies';
import { revokeSession } from './session-renewal';

/**
 * Se há um usuário logado. O proxy já renovou ou apagou os cookies desta
 * requisição. Usar em um componente torna a página dinâmica.
 */
export async function hasSession() {
  return Boolean((await cookies()).get(REFRESH_TOKEN_COOKIE)?.value);
}

/** Não verificado: só a API sabe se ele é válido. */
export async function getAccessToken() {
  return (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
}

/** Só funciona em Server Actions: a renderização não pode gravar cookies. */
export async function saveSession(tokens: AuthTokens) {
  const cookieStore = await cookies();

  toSessionCookies(tokens).forEach((cookie) => cookieStore.set(cookie));
}

/** Só funciona em Server Actions. Sem sessão, não faz nada. */
export async function endSession() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;

  cookieStore.delete(ACCESS_TOKEN_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);

  if (refreshToken) await revokeSession(refreshToken);
}
