// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { findCustomer, updateCustomer } from '@/services/customers';

import { errorResponse, jsonResponse, mockApi } from '../helpers/api';
import { buildAddress, buildCustomer, uuid } from '../helpers/factories';

// O cadastro (`createCustomer`) está em account.test.ts
describe('findCustomer', () => {
  it('should ask for the customer with the token', async () => {
    const customer = buildCustomer();
    const { fetchMock, getPaths } = mockApi(() => jsonResponse(customer));

    await expect(findCustomer(uuid(200), 'access-1')).resolves.toEqual(
      customer,
    );

    expect(getPaths()).toEqual([`/api/users/customers/${uuid(200)}`]);
    const headers = new Headers(fetchMock.mock.calls[0][1].headers);
    expect(headers.get('Authorization')).toBe('Bearer access-1');
  });

  it('should order the addresses from the oldest to the newest', async () => {
    const build = (number: number, createdAt: string) =>
      buildAddress({ id: uuid(number), createdAt });
    mockApi(() =>
      jsonResponse(
        buildCustomer({
          addresses: [
            build(2, '2026-02-01T12:00:00.000Z'),
            build(3, '2026-02-01T12:00:00.001Z'),
            build(1, '2025-12-31T12:00:00.000Z'),
          ],
        }),
      ),
    );

    const customer = await findCustomer(uuid(200), 'access-1');

    expect(customer?.addresses.map(({ id }) => id)).toEqual([
      uuid(1),
      uuid(2),
      uuid(3),
    ]);
  });

  it('should be null when the user is not a customer', async () => {
    mockApi(() => errorResponse(404, 'Cliente não encontrado'));

    await expect(findCustomer(uuid(200), 'access-1')).resolves.toBeNull();
  });

  // Uma falha não pode ser confundida com a falta de cadastro
  it.each([401, 403, 429, 500])(
    'should reject on the status %i',
    async (status) => {
      mockApi(() => errorResponse(status, 'Mensagem'));

      await expect(findCustomer(uuid(200), 'access-1')).rejects.toMatchObject({
        status,
        message: 'Mensagem',
      });
    },
  );

  it('should reject when the API is unreachable', async () => {
    mockApi(() => Promise.reject(new TypeError('fetch failed')));

    await expect(findCustomer(uuid(200), 'access-1')).rejects.toMatchObject({
      status: 503,
    });
  });

  it('should escape the id, so that it cannot reach another route', async () => {
    const { getPaths } = mockApi(() => errorResponse(403, 'Acesso negado'));

    await expect(findCustomer('a/b', 'access-1')).rejects.toThrow();
    expect(getPaths()).toEqual(['/api/users/customers/a%2Fb']);
  });
});

describe('updateCustomer', () => {
  const CHANGES = {
    name: 'Maria Souza',
    cpf: '12345678909',
    phoneNumber: '11987654321',
    dateOfBirth: '1990-05-20',
  };

  it('should send the changes with the token and accept the 204', async () => {
    const { fetchMock, getPaths } = mockApi(
      () => new Response(null, { status: 204 }),
    );

    await expect(
      updateCustomer(uuid(200), CHANGES, 'access-1'),
    ).resolves.toBeUndefined();

    expect(getPaths()).toEqual([`/api/users/customers/${uuid(200)}`]);
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('PUT');
    expect(JSON.parse(String(init.body))).toEqual(CHANGES);
    expect(new Headers(init.headers).get('Authorization')).toBe(
      'Bearer access-1',
    );
  });

  it.each([
    [404, 'Cliente não encontrado'],
    [409, 'CPF já cadastrado'],
  ])('should reject on the status %i', async (status, message) => {
    mockApi(() => errorResponse(status, message));

    await expect(
      updateCustomer(uuid(200), CHANGES, 'access-1'),
    ).rejects.toMatchObject({ status, message });
  });

  it('should escape the id', async () => {
    const { getPaths } = mockApi(() => new Response(null, { status: 204 }));

    await updateCustomer('a/b', CHANGES, 'access-1');

    expect(getPaths()).toEqual(['/api/users/customers/a%2Fb']);
  });
});
