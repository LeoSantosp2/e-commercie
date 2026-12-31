// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { createEmployee, findEmployee } from '@/services/employees';

import { errorResponse, jsonResponse, mockApi } from '../helpers/api';
import { buildEmployee, uuid } from '../helpers/factories';

describe('createEmployee', () => {
  const EMPLOYEE = {
    name: 'Ana Lima',
    email: 'ana@empresa.com',
    password: 'senha1234',
  };

  it('should send the employee with the token of who registers', async () => {
    const { fetchMock, getPaths } = mockApi(() =>
      jsonResponse({ status: 'success', message: 'Criado' }, 201),
    );

    await expect(createEmployee(EMPLOYEE, 'access-1')).resolves.toBeUndefined();

    expect(getPaths()).toEqual(['/api/users/employees']);
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual(EMPLOYEE);
    expect(new Headers(init.headers).get('Authorization')).toBe(
      'Bearer access-1',
    );
  });

  // Diferente da busca, um 404 aqui não é uma resposta sobre o papel
  it.each([400, 401, 403, 404, 409, 429, 500])(
    'should reject on the status %i',
    async (status) => {
      mockApi(() => errorResponse(status, 'Mensagem'));

      await expect(createEmployee(EMPLOYEE, 'access-1')).rejects.toMatchObject({
        status,
        message: 'Mensagem',
      });
    },
  );
});

describe('findEmployee', () => {
  it('should ask for the user with the token of that user', async () => {
    const employee = buildEmployee();
    const { fetchMock, getPaths } = mockApi(() => jsonResponse(employee));

    await expect(findEmployee(uuid(500), 'access-1')).resolves.toEqual(
      employee,
    );

    expect(getPaths()).toEqual([`/api/users/employees/${uuid(500)}`]);
    const headers = new Headers(fetchMock.mock.calls[0][1].headers);
    expect(headers.get('Authorization')).toBe('Bearer access-1');
  });

  it('should be null when the user is not an employee', async () => {
    mockApi(() => errorResponse(404, 'Funcionário não encontrado'));

    await expect(findEmployee(uuid(500), 'access-1')).resolves.toBeNull();
  });

  // Uma falha não pode ser confundida com uma resposta sobre o papel
  it.each([401, 403, 429, 500, 503])(
    'should reject on the status %i',
    async (status) => {
      mockApi(() => errorResponse(status, 'Mensagem'));

      await expect(findEmployee(uuid(500), 'access-1')).rejects.toMatchObject({
        status,
      });
    },
  );

  it('should reject when the API is unreachable', async () => {
    mockApi(() => Promise.reject(new TypeError('fetch failed')));

    await expect(findEmployee(uuid(500), 'access-1')).rejects.toMatchObject({
      status: 503,
    });
  });

  it('should escape the id, so that it cannot reach another route', async () => {
    const { getPaths } = mockApi(() => errorResponse(403, 'Acesso negado'));

    await expect(findEmployee('../customers', 'a')).rejects.toThrow();
    expect(getPaths()).toEqual(['/api/users/employees/..%2Fcustomers']);
  });
});
