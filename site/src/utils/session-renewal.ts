import 'server-only';

import { createHash } from 'node:crypto';

import { ApiError } from '@/services/api';
import { logout, refreshTokens } from '@/services/auth';
import type { AuthTokens } from '@/types/auth';

import { logFailure } from './log-failure';
import { ACCESS_TOKEN_MAX_AGE, REFRESH_TOKEN_MAX_AGE } from './session-cookies';

interface Renewed {
  status: 'renewed';
  tokens: AuthTokens;
  issuedAt: number;
}

export type RenewalResult =
  | Renewed
  /** A sessão acabou: os cookies devem ser apagados. */
  | { status: 'rejected' }
  /** A API falhou: a sessão pode ser válida e deve ser mantida. */
  | { status: 'unavailable' };

interface Session {
  /** O único que a API ainda aceita. Sem ele, a sessão acabou. */
  refreshToken?: string;
  lastRenewal?: Renewed;
  /** Renovação em andamento. */
  renewal?: Promise<RenewalResult>;
}

type SessionMap = Map<string, { session: Session; expiresAt: number }>;

/** Quanto uma página espera pela API antes de seguir sem ela. */
const API_TIMEOUT = 5_000;
/** O mesmo prazo do cookie: depois dele, o navegador não tem mais o token. */
const TOKEN_LIFETIME = REFRESH_TOKEN_MAX_AGE * 1000;
/** Tokens que a API nunca aceitou, já que qualquer pessoa pode inventá-los. */
const UNKNOWN_TOKEN_LIFETIME = 15 * 60_000;
/** Limita a memória. Acima disso, os tokens mais antigos são esquecidos. */
const MAX_TOKENS = 100_000;

// O proxy e as Server Actions são pacotes separados, no mesmo processo: uma
// variável do módulo não seria compartilhada entre eles
const globalStore = globalThis as typeof globalThis & {
  sessionsByToken?: SessionMap;
};
/**
 * Todos os refresh tokens de uma sessão, inclusive os já trocados, levam a ela.
 * Assim, um navegador que não recebeu os cookies novos continua logado.
 */
const sessionsByToken: SessionMap = (globalStore.sessionsByToken ??= new Map());

/** Os tokens antigos não ficam na memória, e a chave tem tamanho fixo. */
function getKey(refreshToken: string) {
  return createHash('sha256').update(refreshToken).digest('base64');
}

function remember(refreshToken: string, session: Session) {
  const now = Date.now();
  sessionsByToken.set(getKey(refreshToken), {
    session,
    expiresAt: now + TOKEN_LIFETIME,
  });

  // O Map mantém a ordem de inclusão: os mais antigos vêm primeiro
  for (const [key, { expiresAt }] of sessionsByToken) {
    if (expiresAt > now && sessionsByToken.size <= MAX_TOKENS) break;
    sessionsByToken.delete(key);
  }
}

function getSession(refreshToken: string) {
  const known = sessionsByToken.get(getKey(refreshToken));
  if (known) return known.session;

  const session: Session = { refreshToken };
  remember(refreshToken, session);

  return session;
}

function isEnded(session: Session) {
  return !session.refreshToken;
}

function end(session: Session) {
  session.refreshToken = undefined;
  session.lastRenewal = undefined;
}

function runLater(callback: () => void, delay: number) {
  setTimeout(callback, delay).unref();
}

/** Deixa de esperar, mas não cancela: a resposta ainda pode ser aproveitada. */
function waitForApi<T>(request: Promise<T>) {
  return Promise.race([
    request,
    new Promise<undefined>((resolve) =>
      runLater(() => resolve(undefined), API_TIMEOUT),
    ),
  ]);
}

async function requestRenewal(
  session: Session,
  refreshToken: string,
): Promise<RenewalResult> {
  const issuedAt = Date.now();

  try {
    const tokens = await refreshTokens(refreshToken);
    const result: Renewed = { status: 'renewed', tokens, issuedAt };
    remember(tokens.refreshToken, session);

    // Um logout durante a espera não pode ser desfeito
    if (!isEnded(session)) {
      session.refreshToken = tokens.refreshToken;
      session.lastRenewal = result;
    }

    return result;
  } catch (error) {
    if (error instanceof ApiError && [400, 401].includes(error.status)) {
      if (!session.lastRenewal) {
        const key = getKey(refreshToken);
        runLater(() => sessionsByToken.delete(key), UNKNOWN_TOKEN_LIFETIME);
      }
      end(session);

      return { status: 'rejected' };
    }

    logFailure('Falha ao renovar a sessão', error);

    return { status: 'unavailable' };
  } finally {
    session.renewal = undefined;
  }
}

/**
 * Uma resposta que já estava a caminho durante o logout pode devolver ao
 * navegador os cookies de uma sessão encerrada.
 */
export function isSessionEnded(refreshToken: string) {
  const known = sessionsByToken.get(getKey(refreshToken));

  return known !== undefined && isEnded(known.session);
}

/**
 * Devolve os tokens atuais da sessão e os renova se estiverem para expirar.
 * Aceita um refresh token já trocado, mas só o atual vai para a API, uma única
 * vez, já que reutilizar um deles encerra todas as sessões do usuário. Esse
 * controle fica na memória: não vale para várias instâncias do servidor nem
 * depois de um reinício.
 */
export async function renewSession(
  refreshToken: string,
): Promise<RenewalResult> {
  const session = getSession(refreshToken);
  if (!session.refreshToken) return { status: 'rejected' };

  const { lastRenewal } = session;
  if (
    lastRenewal &&
    Date.now() - lastRenewal.issuedAt < ACCESS_TOKEN_MAX_AGE * 1000
  ) {
    return lastRenewal;
  }

  session.renewal ??= requestRenewal(session, session.refreshToken);
  const result = await waitForApi(session.renewal);

  // O logout pode ter acontecido durante a espera
  if (isEnded(session)) return { status: 'rejected' };

  return result ?? { status: 'unavailable' };
}

/** Encerra a sessão na API. Aqui, ela termina mesmo que a API falhe. */
export async function revokeSession(refreshToken: string) {
  const session = getSession(refreshToken);
  const { refreshToken: currentToken, renewal } = session;
  if (!currentToken) return;

  end(session);

  async function revoke(token: string) {
    // Se o token estiver sendo trocado, quem vale na API é o novo
    const result = await renewal;

    await logout(
      result?.status === 'renewed' ? result.tokens.refreshToken : token,
    );
  }

  await waitForApi(
    revoke(currentToken).catch((error) =>
      logFailure('Falha ao encerrar a sessão na API', error),
    ),
  );
}
