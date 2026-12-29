import 'server-only';

import type { AuthTokens, LoginResponse } from '@/types/auth';

import { api } from './api';

interface Credentials {
  email: string;
  password: string;
}

/**
 * Vale para clientes e funcionários: a resposta não informa o papel do usuário.
 * Falha com 401 se o email ou a senha estiverem errados e com 429 após muitas
 * tentativas.
 */
export function login({ email, password }: Credentials) {
  return api<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

/**
 * Troca o refresh token por um novo par. Enviar o mesmo token duas vezes
 * encerra todas as sessões do usuário: use `renewSession`, que evita isso.
 */
export function refreshTokens(refreshToken: string) {
  return api<AuthTokens>('/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
  });
}

/** O access token continua válido na API até expirar. */
export function logout(refreshToken: string) {
  return api<void>('/auth/logout', { method: 'POST', body: { refreshToken } });
}
