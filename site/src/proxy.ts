import { NextResponse, type NextRequest } from 'next/server';

import {
  DESTINATION_PARAM,
  hasRejectedSession,
  toLoginDestination,
} from '@/utils/login-destination';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  toSessionCookies,
} from '@/utils/session-cookies';
import { isSessionEnded, renewSession } from '@/utils/session-renewal';

/** Páginas que só fazem sentido para quem não está logado. */
const VISITOR_PATHS = ['/login', '/cadastro'];

/**
 * Renova a sessão antes da página, que não pode gravar cookies ao renderizar, e
 * tira das telas de acesso quem já está logado, levando-o ao destino do login.
 */
export async function proxy(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) return NextResponse.next();

  // O cookie do access token some quando ele está para expirar
  const isValid =
    request.cookies.has(ACCESS_TOKEN_COOKIE) && !isSessionEnded(refreshToken);
  const renewal = isValid ? undefined : await renewSession(refreshToken);

  const { pathname, searchParams } = request.nextUrl;
  // Um envio de formulário (POST) segue para a Server Action, que o responde
  const shouldLeave =
    renewal?.status !== 'rejected' &&
    request.method !== 'POST' &&
    VISITOR_PATHS.includes(pathname) &&
    !hasRejectedSession(searchParams);
  const destination = toLoginDestination(searchParams.get(DESTINATION_PARAM));
  const createResponse = () =>
    shouldLeave
      ? NextResponse.redirect(new URL(destination ?? '/', request.url))
      : NextResponse.next({ request: { headers: request.headers } });

  // Os cookies mudam na requisição, para esta mesma página, e na resposta
  if (renewal?.status === 'renewed') {
    const sessionCookies = toSessionCookies(renewal.tokens, renewal.issuedAt);
    sessionCookies.forEach(({ name, value }) =>
      request.cookies.set(name, value),
    );

    const response = createResponse();
    sessionCookies.forEach((cookie) => response.cookies.set(cookie));
    return response;
  }

  if (renewal?.status === 'rejected') {
    const names = [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE];
    request.cookies.delete(names);

    const response = createResponse();
    names.forEach((name) => response.cookies.delete(name));
    return response;
  }

  return createResponse();
}

export const config = {
  matcher: [
    {
      // Tudo, menos arquivos. A pré-busca de links não precisa renovar a sessão,
      // e só dá para reconhecê-la aqui: o Next.js esconde este header do proxy
      source: '/((?!_next/|uploads/|.*\\.\\w+$).*)',
      missing: [{ type: 'header', key: 'next-router-prefetch' }],
    },
    // Com pré-busca: sem o redirecionamento, a tela viria do cache do navegador
    '/login',
    '/cadastro',
  ],
};
