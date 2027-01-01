// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  createAddress,
  deleteAddress,
  updateAddress,
} from '@/services/addresses';

import { errorResponse, jsonResponse, mockApi } from '../helpers/api';
import { uuid } from '../helpers/factories';

const ADDRESS = {
  address: 'Rua das Flores',
  number: 123,
  complement: 'Apto 45',
  neighborhood: 'Centro',
  zipCode: '01001000',
  city: 'São Paulo',
  state: 'SP',
};
const LIST_PATH = `/api/users/customers/${uuid(200)}/addresses`;
const ESCAPED_LIST_PATH = '/api/users/customers/a%2Fb/addresses';

const CASES = [
  {
    name: 'createAddress',
    call: (customerId = uuid(200)) =>
      createAddress(customerId, ADDRESS, 'access-1'),
    method: 'POST',
    path: LIST_PATH,
    escapedPath: ESCAPED_LIST_PATH,
    body: ADDRESS,
    respond: () =>
      jsonResponse(
        { status: 'success', message: 'Endereço criado com sucesso' },
        201,
      ),
  },
  {
    name: 'updateAddress',
    call: (customerId = uuid(200), addressId = uuid(300)) =>
      updateAddress(customerId, addressId, ADDRESS, 'access-1'),
    method: 'PUT',
    path: `${LIST_PATH}/${uuid(300)}`,
    escapedPath: `${ESCAPED_LIST_PATH}/c%2Fd`,
    body: ADDRESS,
    respond: () => new Response(null, { status: 204 }),
  },
  {
    name: 'deleteAddress',
    call: (customerId = uuid(200), addressId = uuid(300)) =>
      deleteAddress(customerId, addressId, 'access-1'),
    method: 'DELETE',
    path: `${LIST_PATH}/${uuid(300)}`,
    escapedPath: `${ESCAPED_LIST_PATH}/c%2Fd`,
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

    it.each([400, 401, 403, 404, 500])(
      'should reject on the status %i',
      async (status) => {
        mockApi(() => errorResponse(status, 'Mensagem'));

        await expect(call()).rejects.toMatchObject({
          status,
          message: 'Mensagem',
        });
      },
    );

    it('should escape the ids', async () => {
      const { getPaths } = mockApi(respond);

      await call('a/b', 'c/d');

      expect(getPaths()).toEqual([escapedPath]);
    });
  },
);
