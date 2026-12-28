import 'server-only';

import { unstable_rethrow } from 'next/navigation';

const CONNECTION_ERROR =
  'Não foi possível conectar ao servidor. Tente novamente mais tarde.';
const UNEXPECTED_ERROR = 'Ocorreu um erro inesperado. Tente novamente.';

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** Valores `undefined` ficam de fora da query string. */
  query?: Record<string, string | number | undefined>;
  /** Enviado como JSON, exceto `FormData` (upload de arquivos). */
  body?: object;
  accessToken?: string;
}

/**
 * Falha em uma chamada à API. `message` está em português e pode ser exibida ao
 * usuário. `status` é o status HTTP, ou 503 quando a API está inacessível.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(
    status: number,
    message: string,
    options?: { details?: unknown; cause?: unknown },
  ) {
    super(message, { cause: options?.cause });

    this.name = 'ApiError';
    this.status = status;
    this.details = options?.details;
  }
}

function buildUrl(path: string, query: ApiOptions['query'] = {}) {
  if (!process.env.API_URL) {
    throw new Error('API_URL is not set. See .env.example.');
  }

  const url = new URL(`/api${path}`, process.env.API_URL);

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  return url;
}

function buildInit({ method, body, accessToken }: ApiOptions): RequestInit {
  const headers = new Headers({ Accept: 'application/json' });
  const isFormData = body instanceof FormData;

  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  // Com FormData, o próprio fetch define o Content-Type com o boundary
  if (body && !isFormData) headers.set('Content-Type', 'application/json');

  return {
    method,
    headers,
    body: isFormData ? body : body && JSON.stringify(body),
    // Sem isso, o Next.js poderia congelar preços e estoque no build
    cache: 'no-store',
  };
}

function toApiError(status: number, text: string) {
  try {
    const { message, details } = JSON.parse(text);

    if (typeof message === 'string') {
      return new ApiError(status, message, { details });
    }
  } catch {
    // Não veio do tratamento de erros da API (ex: HTML de rota inexistente)
  }

  return new ApiError(status, UNEXPECTED_ERROR);
}

/**
 * Chama a API. `path` é relativo a `/api`. Respostas sem corpo (204) resolvem
 * para `undefined`: use `api<void>` nesses casos.
 */
export async function api<T>(
  path: string,
  { query, ...options }: ApiOptions = {},
): Promise<T> {
  const url = buildUrl(path, query);
  const init = buildInit(options);

  let response: Response;
  let text: string;

  try {
    response = await fetch(url, init);
    text = await response.text();
  } catch (error) {
    // O Next.js usa erros lançados pelo fetch para marcar a rota como dinâmica
    unstable_rethrow(error);

    throw new ApiError(503, CONNECTION_ERROR, { cause: error });
  }

  if (!response.ok) throw toApiError(response.status, text);

  if (!text) return undefined as T;

  try {
    return JSON.parse(text) as T;
  } catch (error) {
    throw new ApiError(502, UNEXPECTED_ERROR, { cause: error });
  }
}
