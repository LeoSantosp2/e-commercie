// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  createReview,
  deleteReview,
  listAllReviews,
  updateReview,
} from '@/services/reviews';
import type { Review } from '@/types/review';

import { errorResponse, jsonResponse, mockApi } from '../helpers/api';
import { buildReview, uuid } from '../helpers/factories';

const LIST_PATH = `/api/products/${uuid(1)}/reviews`;
const REVIEW = { rating: 4, comment: 'Tecido macio' };

const buildReviews = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    buildReview({ id: uuid(index + 1) }),
  );

/** Responde como a API: só o lote pedido, com o total. */
function mockReviews(reviews: Review[]) {
  return mockApi(({ searchParams }) => {
    const skip = Number(searchParams.get('skip'));
    const limit = Number(searchParams.get('limit'));

    return jsonResponse({
      data: reviews.slice(skip, skip + limit),
      total: reviews.length,
    });
  });
}

describe('listAllReviews', () => {
  it.each([
    { count: 0, skips: [0] },
    { count: 1, skips: [0] },
    { count: 100, skips: [0] },
    { count: 101, skips: [0, 100] },
    { count: 250, skips: [0, 100, 200] },
  ])(
    'should load $count reviews in batches, in order',
    async ({ count, skips }) => {
      const reviews = buildReviews(count);
      const { getPaths } = mockReviews(reviews);

      await expect(listAllReviews(uuid(1))).resolves.toEqual(reviews);

      expect(getPaths()).toEqual(
        skips.map((skip) => `${LIST_PATH}?skip=${skip}&limit=100`),
      );
    },
  );

  it('should not repeat a review pushed to the next batch meanwhile', async () => {
    const reviews = buildReviews(150);
    const newest = buildReview({ id: uuid(999) });
    mockApi(({ searchParams }) =>
      // A avaliação nova chega entre o primeiro lote e o segundo
      searchParams.get('skip') === '0'
        ? jsonResponse({ data: reviews.slice(0, 100), total: 150 })
        : jsonResponse({
            data: [newest, ...reviews].slice(100, 200),
            total: 151,
          }),
    );

    await expect(listAllReviews(uuid(1))).resolves.toEqual(reviews);
  });

  it('should be public', async () => {
    const { fetchMock } = mockReviews([]);

    await listAllReviews(uuid(1));

    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init.headers).has('Authorization')).toBe(false);
  });

  it('should escape the id', async () => {
    const { getPaths } = mockReviews([]);

    await listAllReviews('a/b');

    expect(getPaths()).toEqual([
      '/api/products/a%2Fb/reviews?skip=0&limit=100',
    ]);
  });

  it.each(['0', '100'])(
    'should reject, instead of showing a part, when the batch %s fails',
    async (failing) => {
      mockApi(({ searchParams }) =>
        searchParams.get('skip') === failing
          ? errorResponse(500, 'Erro interno')
          : jsonResponse({ data: buildReviews(100), total: 150 }),
      );

      await expect(listAllReviews(uuid(1))).rejects.toMatchObject({
        status: 500,
      });
    },
  );
});

const CASES = [
  {
    name: 'createReview',
    call: (id = uuid(1)) => createReview(id, REVIEW, 'access-1'),
    method: 'POST',
    path: LIST_PATH,
    escapedPath: '/api/products/a%2Fb/reviews',
    body: REVIEW,
    respond: () =>
      jsonResponse(
        { status: 'success', message: 'Avaliação criada com sucesso' },
        201,
      ),
  },
  {
    name: 'updateReview',
    call: (id = uuid(800)) => updateReview(id, REVIEW, 'access-1'),
    method: 'PUT',
    path: `/api/reviews/${uuid(800)}`,
    escapedPath: '/api/reviews/a%2Fb',
    body: REVIEW,
    respond: () => new Response(null, { status: 204 }),
  },
  {
    name: 'deleteReview',
    call: (id = uuid(800)) => deleteReview(id, 'access-1'),
    method: 'DELETE',
    path: `/api/reviews/${uuid(800)}`,
    escapedPath: '/api/reviews/a%2Fb',
    body: undefined,
    respond: () => new Response(null, { status: 204 }),
  },
];

describe.each(CASES)(
  '$name',
  ({ call, method, path, escapedPath, body, respond }) => {
    it(`should make the ${method} with the token`, async () => {
      const { fetchMock, getPaths } = mockApi(respond);

      await expect(call()).resolves.toBeUndefined();

      expect(getPaths()).toEqual([path]);
      const [, init] = fetchMock.mock.calls[0];
      expect(init.method).toBe(method);
      expect(init.body && JSON.parse(String(init.body))).toEqual(body);
      expect(new Headers(init.headers).get('Authorization')).toBe(
        'Bearer access-1',
      );
    });

    it.each([400, 401, 403, 404, 409, 500])(
      'should reject on the status %i',
      async (status) => {
        mockApi(() => errorResponse(status, 'Mensagem'));

        await expect(call()).rejects.toMatchObject({
          status,
          message: 'Mensagem',
        });
      },
    );

    it('should escape the id', async () => {
      const { getPaths } = mockApi(respond);

      await call('a/b');

      expect(getPaths()).toEqual([escapedPath]);
    });
  },
);
