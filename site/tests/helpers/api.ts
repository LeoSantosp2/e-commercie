import { vi } from 'vitest';

export const API_URL = 'http://api.test:3333';

type Handler = (url: URL, init: RequestInit) => Response | Promise<Response>;

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Erro no formato da API: `{ status: 'error', message, details? }`. */
export function errorResponse(
  status: number,
  message: string,
  details?: unknown,
) {
  return jsonResponse({ status: 'error', message, details }, status);
}

/** Substitui o fetch e define a `API_URL` até o fim do teste. */
export function mockApi(handler: Handler) {
  const fetchMock = vi.fn(async (input: URL, init: RequestInit) =>
    handler(input, init),
  );

  vi.stubEnv('API_URL', API_URL);
  vi.stubGlobal('fetch', fetchMock);

  return {
    fetchMock,
    /** Caminho e query string de cada chamada, na ordem em que foram feitas. */
    getPaths: () =>
      fetchMock.mock.calls.map(([url]) => `${url.pathname}${url.search}`),
  };
}
