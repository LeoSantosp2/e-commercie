// @vitest-environment node
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import {
  addAddress,
  editAddress,
  removeAddress,
  savePersonalData,
} from '@/containers/profile/actions';
import {
  createAddress,
  deleteAddress,
  updateAddress,
} from '@/services/addresses';
import { ApiError } from '@/services/api';
import { logout } from '@/services/auth';
import { updateCustomer } from '@/services/customers';

import { buildAccessToken } from '../../helpers/access-token';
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
vi.mock('@/services/addresses');
vi.mock('@/services/auth');
vi.mock('@/services/customers');

const USER_ID = uuid(200);
const ADDRESS_ID = uuid(300);
const TOKEN = buildAccessToken({ sub: USER_ID });

const PERSONAL_DATA = {
  name: ' Maria Silva ',
  cpf: '123.456.789-09',
  phoneNumber: '(11) 98765-4321',
  dateOfBirth: '20/05/1990',
};
const ADDRESS = {
  address: ' Rua das Flores ',
  number: '123',
  complement: ' ',
  neighborhood: 'Centro',
  zipCode: '01001-000',
  city: 'São Paulo',
  state: 'SP',
};
const SENT_ADDRESS = {
  address: 'Rua das Flores',
  number: 123,
  complement: undefined,
  neighborhood: 'Centro',
  zipCode: '01001000',
  city: 'São Paulo',
  state: 'SP',
};

const ACTIONS = [
  {
    name: 'savePersonalData',
    run: () => savePersonalData({ ...PERSONAL_DATA, email: 'x@email.com' }),
    runInvalid: () => savePersonalData(undefined),
    service: updateCustomer as Mock,
    sent: [
      USER_ID,
      {
        name: 'Maria Silva',
        cpf: '12345678909',
        phoneNumber: '11987654321',
        dateOfBirth: '1990-05-20',
      },
      TOKEN,
    ],
    log: 'Falha ao salvar os dados do cliente',
  },
  {
    name: 'addAddress',
    run: () => addAddress({ ...ADDRESS, id: ADDRESS_ID }),
    runInvalid: () => addAddress(undefined),
    service: createAddress as Mock,
    sent: [USER_ID, SENT_ADDRESS, TOKEN],
    log: 'Falha ao cadastrar o endereço',
  },
  {
    name: 'editAddress',
    run: () => editAddress(ADDRESS_ID, ADDRESS),
    runInvalid: () => editAddress(undefined, undefined),
    service: updateAddress as Mock,
    sent: [USER_ID, ADDRESS_ID, SENT_ADDRESS, TOKEN],
    log: 'Falha ao atualizar o endereço',
  },
  {
    name: 'removeAddress',
    run: () => removeAddress(ADDRESS_ID),
    runInvalid: () => removeAddress(undefined),
    service: deleteAddress as Mock,
    sent: [USER_ID, ADDRESS_ID, TOKEN],
    log: 'Falha ao excluir o endereço',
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

describe.each(ACTIONS)('$name', ({ run, runInvalid, service, sent, log }) => {
  it('should call the API for the user of the token and refresh the page', async () => {
    await expect(run()).resolves.toStrictEqual({ status: 'success' });

    expect(service).toHaveBeenCalledExactlyOnceWith(...sent);
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/perfil');
  });

  // Com dados inválidos também: o acesso é verificado antes deles
  describe.each([
    { data: 'valid', call: run },
    { data: 'invalid', call: runInvalid },
  ])('with $data data', ({ call }) => {
    it('should send a visitor to the login', async () => {
      resetSessions();

      await expect(catchRedirect(call())).resolves.toMatchObject({
        url: '/login',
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
      // A sessão ainda pode ser válida
      expect(getCookies()).toHaveLength(1);
    });
  });

  it('should end the session and go to the login on 401', async () => {
    service.mockRejectedValue(new ApiError(401, 'Token inválido'));

    await expect(catchRedirect(run())).resolves.toMatchObject({
      url: '/login',
    });

    expect(getCookies()).toEqual([]);
    expect(logout).toHaveBeenCalledExactlyOnceWith('refresh-1');
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    [403, 'failed'],
    [404, 'not-found'],
  ])(
    'should refresh the outdated page on %i, with the result "%s"',
    async (status, result) => {
      service.mockRejectedValue(new ApiError(status, 'Mensagem'));

      await expect(run()).resolves.toEqual({
        status: result,
        message: 'Mensagem',
      });
      expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/perfil');
      expect(getCookies()).toHaveLength(2);
    },
  );

  // 503 é também o status de uma API inacessível
  it.each([400, 429, 500, 503])(
    'should report the message of the status %i, without refreshing',
    async (status) => {
      service.mockRejectedValue(new ApiError(status, 'Mensagem'));

      await expect(run()).resolves.toEqual({
        status: 'failed',
        message: 'Mensagem',
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it('should log a failure of the API without personal data', async () => {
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
});

// As outras actions só existem no perfil, e os testes acima esperam `/login`
describe('login destination of addAddress', () => {
  const DESTINATIONS = [
    {
      destination: '/finalizar-compra',
      url: '/login?destino=/finalizar-compra',
    },
    { destination: 'https://site-falso.test', url: '/login' },
    { destination: '//site-falso.test', url: '/login' },
    { destination: ['/finalizar-compra'], url: '/login' },
  ];

  it.each(DESTINATIONS)(
    'should send a visitor with $destination to $url',
    async ({ destination, url }) => {
      resetSessions();

      await expect(
        catchRedirect(addAddress(ADDRESS, destination)),
      ).resolves.toMatchObject({ url });
      expectNoApiCall();
    },
  );

  it.each(DESTINATIONS)(
    'should end a refused session with $destination and go to $url',
    async ({ destination, url }) => {
      vi.mocked(createAddress).mockRejectedValue(
        new ApiError(401, 'Token inválido'),
      );

      await expect(
        catchRedirect(addAddress(ADDRESS, destination)),
      ).resolves.toMatchObject({ url });
      expect(getCookies()).toEqual([]);
    },
  );
});

describe('validation of the personal data', () => {
  it.each([
    [{ name: ' ' }, { name: 'Digite seu nome.' }],
    [
      { cpf: '123.456.789-00' },
      { cpf: 'Confira o CPF. Os números não batem.' },
    ],
    [{ phoneNumber: '123' }, { phoneNumber: 'Digite o telefone com DDD.' }],
    [
      { dateOfBirth: '31/02/1990' },
      { dateOfBirth: 'Digite uma data válida, como 25/03/1990.' },
    ],
  ])('should not call the API with %j', async (changes, errors) => {
    await expect(
      savePersonalData({ ...PERSONAL_DATA, ...changes }),
    ).resolves.toEqual({ status: 'invalid', errors });
    expectNoApiCall();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    { input: undefined },
    { input: null },
    { input: 'texto' },
    { input: { name: ['Maria'] } },
  ])(
    'should require every field when it receives $input',
    async ({ input }) => {
      await expect(savePersonalData(input)).resolves.toEqual({
        status: 'invalid',
        errors: {
          name: expect.any(String),
          cpf: expect.any(String),
          phoneNumber: expect.any(String),
          dateOfBirth: expect.any(String),
        },
      });
      expectNoApiCall();
    },
  );

  it('should report a CPF of another customer on the field', async () => {
    vi.mocked(updateCustomer).mockRejectedValue(
      new ApiError(409, 'CPF já cadastrado'),
    );

    await expect(savePersonalData(PERSONAL_DATA)).resolves.toEqual({
      status: 'invalid',
      errors: { cpf: 'CPF já cadastrado' },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('should mark the fields that the API rejected', async () => {
    const details = [
      { code: 'custom', path: ['phoneNumber'], message: 'Inválido' },
    ];
    vi.mocked(updateCustomer).mockRejectedValue(
      new ApiError(400, 'Erro de validação', { details }),
    );

    await expect(savePersonalData(PERSONAL_DATA)).resolves.toEqual({
      status: 'invalid',
      errors: { phoneNumber: 'Digite o telefone com DDD.' },
    });
  });
});

describe.each([
  { name: 'addAddress', save: addAddress, service: createAddress as Mock },
  {
    name: 'editAddress',
    save: (input: unknown) => editAddress(ADDRESS_ID, input),
    service: updateAddress as Mock,
  },
])('validation of $name', ({ save, service }) => {
  it.each([
    [{ number: '0' }, { number: 'Digite o número.' }],
    [{ zipCode: '123' }, { zipCode: 'O CEP tem 8 números.' }],
    [{ state: 'XX' }, { state: 'Escolha.' }],
  ])('should not call the API with %j', async (changes, errors) => {
    await expect(save({ ...ADDRESS, ...changes })).resolves.toEqual({
      status: 'invalid',
      errors,
    });
    expectNoApiCall();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('should require every field but the complement', async () => {
    await expect(save(undefined)).resolves.toEqual({
      status: 'invalid',
      errors: {
        address: expect.any(String),
        number: expect.any(String),
        neighborhood: expect.any(String),
        zipCode: expect.any(String),
        city: expect.any(String),
        state: expect.any(String),
      },
    });
    expectNoApiCall();
  });

  it('should mark the fields that the API rejected', async () => {
    const details = [
      { code: 'custom', path: ['zipCode'], message: 'Inválido' },
    ];
    service.mockRejectedValue(
      new ApiError(400, 'Erro de validação', { details }),
    );

    await expect(save(ADDRESS)).resolves.toEqual({
      status: 'invalid',
      errors: { zipCode: 'O CEP tem 8 números.' },
    });
  });
});

describe.each([
  {
    name: 'editAddress',
    call: (id: unknown) => editAddress(id, ADDRESS),
  },
  { name: 'removeAddress', call: removeAddress },
])('id of $name', ({ call }) => {
  it.each([
    { id: undefined },
    { id: '' },
    { id: 'x' },
    { id: `${ADDRESS_ID}/x` },
    { id: [ADDRESS_ID] },
  ])('should not call the API with $id', async ({ id }) => {
    await expect(call(id)).resolves.toEqual({
      status: 'not-found',
      message: 'Endereço não encontrado',
    });
    expectNoApiCall();
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/perfil');
  });
});
