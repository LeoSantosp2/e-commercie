// @vitest-environment node
import { redirect } from 'next/navigation';
import { describe, expect, it, vi } from 'vitest';

import { api, ApiError } from '@/services/api';

import { API_URL, errorResponse, jsonResponse, mockApi } from '../helpers/api';

const UNEXPECTED_ERROR = 'Ocorreu um erro inesperado. Tente novamente.';
const CONNECTION_ERROR =
  'Não foi possível conectar ao servidor. Tente novamente mais tarde.';

async function getError(request: Promise<unknown>) {
  const error = await request.then(
    () => undefined,
    (reason: unknown) => reason,
  );

  if (!(error instanceof ApiError)) {
    throw new Error('Expected the request to reject with an ApiError');
  }

  return error;
}

describe('api', () => {
  describe('request', () => {
    it('should call the /api route and return the parsed body', async () => {
      const { fetchMock } = mockApi(() => jsonResponse({ id: '1' }));

      await expect(api('/products/1')).resolves.toEqual({ id: '1' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0][0].href).toBe(`${API_URL}/api/products/1`);
    });

    it('should send every defined query value, including zero', async () => {
      const { fetchMock } = mockApi(() => jsonResponse([]));

      await api('/products', {
        query: { skip: 0, name: 'calça & cia', size: undefined },
      });

      const url = fetchMock.mock.calls[0][0];
      expect(url.pathname).toBe('/api/products');
      expect(Object.fromEntries(url.searchParams)).toEqual({
        skip: '0',
        name: 'calça & cia',
      });
    });

    it('should never cache, so that prices and stock stay current', async () => {
      const { fetchMock } = mockApi(() => jsonResponse([]));

      await api('/products');

      expect(fetchMock.mock.calls[0][1].cache).toBe('no-store');
    });

    it('should not send credentials or a content type by default', async () => {
      const { fetchMock } = mockApi(() => jsonResponse([]));

      await api('/products');

      const headers = new Headers(fetchMock.mock.calls[0][1].headers);
      expect(headers.get('Accept')).toBe('application/json');
      expect(headers.has('Authorization')).toBe(false);
      expect(headers.has('Content-Type')).toBe(false);
    });

    it('should send the body as JSON with the access token', async () => {
      const { fetchMock } = mockApi(() =>
        jsonResponse({ status: 'success', message: 'Criado' }, 201),
      );

      await api('/categories', {
        method: 'POST',
        body: { name: 'Calças' },
        accessToken: 'token-123',
      });

      const init = fetchMock.mock.calls[0][1];
      const headers = new Headers(init.headers);
      expect(init.method).toBe('POST');
      expect(init.body).toBe('{"name":"Calças"}');
      expect(headers.get('Content-Type')).toBe('application/json');
      expect(headers.get('Authorization')).toBe('Bearer token-123');
    });

    it('should let fetch set the content type of a file upload', async () => {
      const { fetchMock } = mockApi(() => jsonResponse({}, 201));
      const body = new FormData();
      body.set('file', new Blob(['x']), 'foto.webp');

      await api('/products/1/images', { method: 'POST', body });

      const init = fetchMock.mock.calls[0][1];
      expect(init.body).toBe(body);
      expect(new Headers(init.headers).has('Content-Type')).toBe(false);
    });

    it('should resolve to undefined for a 204 without body', async () => {
      mockApi(() => new Response(null, { status: 204 }));

      await expect(
        api<void>('/products/1', { method: 'DELETE' }),
      ).resolves.toBeUndefined();
    });

    it('should fail without calling the API when API_URL is not set', async () => {
      const { fetchMock } = mockApi(() => jsonResponse([]));
      vi.stubEnv('API_URL', '');

      await expect(api('/products')).rejects.toThrow('API_URL is not set');
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('errors', () => {
    it.each([
      [401, 'Token inválido'],
      [403, 'Acesso negado'],
      [404, 'Produto não encontrado'],
      [429, 'Muitas tentativas. Tente novamente mais tarde'],
    ])(
      'should keep the status %i and the API message',
      async (status, text) => {
        mockApi(() => errorResponse(status, text));

        const error = await getError(api('/products/1'));

        expect(error.status).toBe(status);
        expect(error.message).toBe(text);
        expect(error.details).toBeUndefined();
      },
    );

    it('should keep the details of a validation error', async () => {
      const details = [
        { code: 'too_small', path: ['name'], message: 'Nome obrigatório' },
      ];
      mockApi(() => errorResponse(400, 'Erro de validação', details));

      const error = await getError(
        api('/categories', { method: 'POST', body: { name: '' } }),
      );

      expect(error.status).toBe(400);
      expect(error.message).toBe('Erro de validação');
      expect(error.details).toEqual(details);
    });

    it.each([
      ['HTML', '<html>Not found</html>'],
      ['an empty body', ''],
      ['JSON null', 'null'],
      ['JSON without a text message', '{"message":{"code":1}}'],
    ])('should use a generic message for an error with %s', async (_, body) => {
      mockApi(() => new Response(body, { status: 500 }));

      const error = await getError(api('/products'));

      expect(error.status).toBe(500);
      expect(error.message).toBe(UNEXPECTED_ERROR);
    });

    it('should report a network failure as 503 and keep the cause', async () => {
      const cause = new TypeError('fetch failed');
      mockApi(() => Promise.reject(cause));

      const error = await getError(api('/products'));

      expect(error.status).toBe(503);
      expect(error.message).toBe(CONNECTION_ERROR);
      expect(error.cause).toBe(cause);
    });

    it('should report a connection lost while reading the body as 503', async () => {
      const body = new ReadableStream({
        start: (controller) => controller.error(new TypeError('terminated')),
      });
      mockApi(() => new Response(body, { status: 200 }));

      const error = await getError(api('/products'));

      expect(error.status).toBe(503);
      expect(error.message).toBe(CONNECTION_ERROR);
    });

    it('should report a successful response with invalid JSON as 502', async () => {
      mockApi(() => new Response('<html></html>', { status: 200 }));

      const error = await getError(api('/products'));

      expect(error.status).toBe(502);
      expect(error.message).toBe(UNEXPECTED_ERROR);
    });

    it('should not turn the control flow errors of Next.js into API errors', async () => {
      mockApi(() => redirect('/destino'));

      await expect(api('/products')).rejects.toThrow('NEXT_REDIRECT');
    });
  });
});
