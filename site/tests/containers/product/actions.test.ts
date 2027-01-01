// @vitest-environment node
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import {
  addReview,
  editReview,
  removeReview,
} from '@/containers/product/actions';
import { ApiError } from '@/services/api';
import { logout } from '@/services/auth';
import { createReview, deleteReview, updateReview } from '@/services/reviews';

import { buildAccessToken } from '../../helpers/access-token';
import { PRODUCT_DESTINATION } from '../../helpers/destinations';
import { uuid } from '../../helpers/factories';
import { catchRedirect } from '../../helpers/redirect';
import {
  cookieStore,
  getCookies,
  openSession,
  resetSessions,
} from '../../helpers/session';

vi.mock('next/headers', async () => {
  const helpers = await import('../../helpers/session');

  return { cookies: async () => helpers.cookieStore };
});
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/services/auth');
vi.mock('@/services/reviews');

const PRODUCT_ID = uuid(1);
const REVIEW_ID = uuid(800);
const TOKEN = buildAccessToken({ sub: uuid(200) });
const LOGIN_URL = `/login?destino=${PRODUCT_DESTINATION}`;

const RATING_ERROR = 'Escolha uma nota de 1 a 5 estrelas.';
const EMPTY_ERROR = 'Escreva um comentário.';
const LENGTH_ERROR = 'Reduza o comentário para até 500 caracteres.';

const INPUT = { rating: 4, comment: '  Tecido macio ', customerId: uuid(2) };
const SENT = { rating: 4, comment: 'Tecido macio' };

const ACTIONS = [
  {
    name: 'addReview',
    runFor: (productId: unknown) => addReview(productId, INPUT),
    runInvalid: () => addReview(PRODUCT_ID, undefined),
    service: createReview as Mock,
    sent: [PRODUCT_ID, SENT, TOKEN],
    log: 'Falha ao enviar a avaliação',
  },
  {
    name: 'editReview',
    runFor: (productId: unknown) => editReview(productId, REVIEW_ID, INPUT),
    runInvalid: () => editReview(PRODUCT_ID, undefined, undefined),
    service: updateReview as Mock,
    sent: [REVIEW_ID, SENT, TOKEN],
    log: 'Falha ao atualizar a avaliação',
  },
  {
    name: 'removeReview',
    runFor: (productId: unknown) => removeReview(productId, REVIEW_ID),
    runInvalid: () => removeReview(PRODUCT_ID, undefined),
    service: deleteReview as Mock,
    sent: [REVIEW_ID, TOKEN],
    log: 'Falha ao excluir a avaliação',
  },
];

function expectNoApiCall() {
  ACTIONS.forEach(({ service }) => expect(service).not.toHaveBeenCalled());
}

beforeEach(() => {
  resetSessions();
  openSession('refresh-1', TOKEN);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.mocked(logout).mockResolvedValue();
  ACTIONS.forEach(({ service }) => service.mockResolvedValue(undefined));
});

describe.each(ACTIONS)(
  '$name',
  ({ runFor, runInvalid, service, sent, log }) => {
    const run = () => runFor(PRODUCT_ID);

    it('should call the API with the token and refresh the product', async () => {
      await expect(run()).resolves.toStrictEqual({ status: 'success' });

      // Nada além da nota e do comentário vai para a API
      expect(service.mock.calls).toStrictEqual([sent]);
      expect(revalidatePath).toHaveBeenCalledExactlyOnceWith(
        PRODUCT_DESTINATION,
      );
    });

    // Com dados inválidos também: o acesso é verificado antes deles
    describe.each([
      { data: 'valid', call: run },
      { data: 'invalid', call: runInvalid },
    ])('with $data data', ({ call }) => {
      it('should send a visitor to the login, which comes back', async () => {
        resetSessions();

        await expect(catchRedirect(call())).resolves.toMatchObject({
          url: LOGIN_URL,
        });
        expectNoApiCall();
        expect(revalidatePath).not.toHaveBeenCalled();
      });

      it('should fail when the session could not be renewed', async () => {
        cookieStore.delete('access_token');

        await expect(call()).resolves.toEqual({
          status: 'failed',
          message:
            'Não foi possível confirmar sua sessão. Tente novamente mais tarde.',
        });
        expectNoApiCall();
        expect(revalidatePath).not.toHaveBeenCalled();
        // A sessão ainda pode ser válida
        expect(getCookies()).toHaveLength(1);
      });
    });

    it.each([
      { productId: undefined },
      { productId: null },
      { productId: '' },
      { productId: 'x' },
      { productId: [PRODUCT_ID] },
      { productId: `${PRODUCT_ID}/x` },
      { productId: '../admin' },
      { productId: '/site-falso.test' },
    ])(
      'should do nothing with the product id $productId',
      async ({ productId }) => {
        await expect(runFor(productId)).resolves.toStrictEqual({
          status: 'not-found',
        });
        expectNoApiCall();
        expect(revalidatePath).not.toHaveBeenCalled();

        resetSessions();
        await expect(catchRedirect(runFor(productId))).resolves.toMatchObject({
          url: '/login',
        });
      },
    );

    it('should end the session and go to the login on 401', async () => {
      service.mockRejectedValue(new ApiError(401, 'Token inválido'));

      await expect(catchRedirect(run())).resolves.toMatchObject({
        url: LOGIN_URL,
      });

      expect(getCookies()).toEqual([]);
      expect(logout).toHaveBeenCalledExactlyOnceWith('refresh-1');
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    it.each([
      [403, { status: 'forbidden', message: 'Mensagem' }],
      [404, { status: 'not-found' }],
      [409, { status: 'already-reviewed' }],
    ])('should refresh the outdated page on %i', async (status, result) => {
      service.mockRejectedValue(new ApiError(status, 'Mensagem'));

      await expect(run()).resolves.toStrictEqual(result);
      expect(revalidatePath).toHaveBeenCalledExactlyOnceWith(
        PRODUCT_DESTINATION,
      );
      expect(getCookies()).toHaveLength(2);
    });

    // 503 é também o status de uma API inacessível
    it.each([400, 429, 500, 503])(
      'should report the message of the status %i, without refreshing',
      async (status) => {
        service.mockRejectedValue(new ApiError(status, 'Mensagem'));

        await expect(run()).resolves.toStrictEqual({
          status: 'failed',
          message: 'Mensagem',
        });
        expect(revalidatePath).not.toHaveBeenCalled();
      },
    );

    it('should log a failure of the API without the review or the token', async () => {
      service.mockRejectedValue(new ApiError(500, 'Erro interno'));

      await run();

      expect(console.error).toHaveBeenCalledExactlyOnceWith(
        `${log}: 500 Erro interno`,
      );
    });

    it('should rethrow errors that did not come from the API', async () => {
      service.mockRejectedValue(new Error('bug'));

      await expect(run()).rejects.toThrow('bug');
      expect(revalidatePath).not.toHaveBeenCalled();
    });
  },
);

describe.each([
  {
    name: 'addReview',
    save: (input: unknown) => addReview(PRODUCT_ID, input),
    service: createReview as Mock,
  },
  {
    name: 'editReview',
    save: (input: unknown) => editReview(PRODUCT_ID, REVIEW_ID, input),
    service: updateReview as Mock,
  },
])('validation of $name', ({ save, service }) => {
  it.each([
    { input: undefined },
    { input: null },
    { input: 'texto' },
    { input: 5 },
    { input: [] },
    { input: {} },
    { input: { rating: '5', comment: ['Tecido macio'] } },
  ])(
    'should require both fields when it receives $input',
    async ({ input }) => {
      await expect(save(input)).resolves.toStrictEqual({
        status: 'invalid',
        errors: { rating: RATING_ERROR, comment: EMPTY_ERROR },
      });
      expectNoApiCall();
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it.each([
    [{ rating: 0 }, { rating: RATING_ERROR }],
    [{ rating: 6 }, { rating: RATING_ERROR }],
    [{ comment: ' \n ' }, { comment: EMPTY_ERROR }],
    [{ comment: 'a'.repeat(501) }, { comment: LENGTH_ERROR }],
  ])('should not call the API with %j', async (changes, errors) => {
    await expect(save({ ...INPUT, ...changes })).resolves.toStrictEqual({
      status: 'invalid',
      errors,
    });
    expectNoApiCall();
  });

  it('should mark the field that the API rejected', async () => {
    const details = [
      { code: 'invalid_type', path: ['rating'], message: 'Nota inválida' },
    ];
    service.mockRejectedValue(
      new ApiError(400, 'Erro de validação', { details }),
    );

    await expect(save(INPUT)).resolves.toStrictEqual({
      status: 'invalid',
      errors: { rating: RATING_ERROR },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe.each([
  {
    name: 'editReview',
    call: (id: unknown) => editReview(PRODUCT_ID, id, INPUT),
  },
  {
    name: 'removeReview',
    call: (id: unknown) => removeReview(PRODUCT_ID, id),
  },
])('review id of $name', ({ call }) => {
  it.each([
    { id: undefined },
    { id: '' },
    { id: 'x' },
    { id: `${REVIEW_ID}/x` },
    { id: '../users/customers' },
    { id: [REVIEW_ID] },
  ])('should not call the API with $id', async ({ id }) => {
    await expect(call(id)).resolves.toStrictEqual({ status: 'not-found' });
    expectNoApiCall();
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith(PRODUCT_DESTINATION);
  });
});
