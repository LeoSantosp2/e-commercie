import type { AuthTokens } from '@/types/auth';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

/**
 * Em segundos. Na API, o access token vale 15 minutos e o refresh token, 7 dias.
 * O primeiro cookie some um minuto antes, para o token ser renovado sem expirar
 * no meio de uma requisição.
 */
export const ACCESS_TOKEN_MAX_AGE = 14 * 60;
export const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60;

/**
 * Cookies que o JavaScript da página não consegue ler. Os prazos contam desde a
 * emissão, já que os mesmos tokens podem ser entregues de novo mais tarde.
 */
export function toSessionCookies(
  { accessToken, refreshToken }: AuthTokens,
  issuedAt = Date.now(),
) {
  const age = Math.floor((Date.now() - issuedAt) / 1000);
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  } as const;

  return [
    {
      ...options,
      name: ACCESS_TOKEN_COOKIE,
      value: accessToken,
      maxAge: ACCESS_TOKEN_MAX_AGE - age,
    },
    {
      ...options,
      name: REFRESH_TOKEN_COOKIE,
      value: refreshToken,
      maxAge: REFRESH_TOKEN_MAX_AGE - age,
    },
  ];
}
