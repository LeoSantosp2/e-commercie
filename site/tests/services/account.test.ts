// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { login, logout, refreshTokens } from '@/services/auth';
import { createCustomer } from '@/services/customers';

import { errorResponse, jsonResponse, mockApi } from '../helpers/api';

const CREDENTIALS = { email: 'maria@email.com', password: 'senha1234' };
const CUSTOMER = { name: 'Maria Silva', ...CREDENTIALS };

describe('createCustomer', () => {
  it('should send the customer to the API', async () => {
    const { fetchMock, getPaths } = mockApi(() =>
      jsonResponse(
        { status: 'success', message: 'Cliente criado com sucesso' },
        201,
      ),
    );

    await expect(createCustomer(CUSTOMER)).resolves.toBeUndefined();

    expect(getPaths()).toEqual(['/api/users/customers']);
    const { method, body } = fetchMock.mock.calls[0][1];
    expect(method).toBe('POST');
    expect(JSON.parse(String(body))).toEqual(CUSTOMER);
  });

  it('should reject when the email is already registered', async () => {
    mockApi(() => errorResponse(409, 'E-mail já cadastrado'));

    await expect(createCustomer(CUSTOMER)).rejects.toMatchObject({
      status: 409,
      message: 'E-mail já cadastrado',
    });
  });
});

describe('login', () => {
  it('should send only the credentials, outside the URL', async () => {
    const { fetchMock, getPaths } = mockApi(() =>
      jsonResponse({ id: 'u', accessToken: 'a', refreshToken: 'r' }),
    );

    await expect(login(CUSTOMER)).resolves.toEqual({
      id: 'u',
      accessToken: 'a',
      refreshToken: 'r',
    });

    expect(getPaths()).toEqual(['/api/auth/login']);
    const { method, body } = fetchMock.mock.calls[0][1];
    expect(method).toBe('POST');
    expect(JSON.parse(String(body))).toEqual(CREDENTIALS);
  });

  it('should reject wrong credentials', async () => {
    mockApi(() => errorResponse(401, 'E-mail ou senha inválidos'));

    await expect(login(CREDENTIALS)).rejects.toMatchObject({
      status: 401,
      message: 'E-mail ou senha inválidos',
    });
  });
});

describe('refreshTokens', () => {
  it('should exchange the refresh token for a new pair', async () => {
    const tokens = { accessToken: 'a2', refreshToken: 'r2' };
    const { fetchMock, getPaths } = mockApi(() => jsonResponse(tokens));

    await expect(refreshTokens('r1')).resolves.toEqual(tokens);

    expect(getPaths()).toEqual(['/api/auth/refresh']);
    const { method, body } = fetchMock.mock.calls[0][1];
    expect(method).toBe('POST');
    expect(JSON.parse(String(body))).toEqual({ refreshToken: 'r1' });
  });

  it('should reject an expired token', async () => {
    mockApi(() => errorResponse(401, 'Refresh token expirado'));

    await expect(refreshTokens('r1')).rejects.toMatchObject({ status: 401 });
  });
});

describe('logout', () => {
  it('should send the refresh token and accept the 204', async () => {
    const { fetchMock, getPaths } = mockApi(
      () => new Response(null, { status: 204 }),
    );

    await expect(logout('r1')).resolves.toBeUndefined();

    expect(getPaths()).toEqual(['/api/auth/logout']);
    const { method, body } = fetchMock.mock.calls[0][1];
    expect(method).toBe('POST');
    expect(JSON.parse(String(body))).toEqual({ refreshToken: 'r1' });
  });
});
