import 'server-only';

import type { Employee } from '@/types/employee';

import { api, ApiError } from './api';

interface NewEmployee {
  name: string;
  email: string;
  password: string;
}

/**
 * Só para funcionários. Falha com 409 se o email já tiver conta, mesmo que de
 * cliente, e com 429 após muitas tentativas.
 */
export async function createEmployee(
  employee: NewEmployee,
  accessToken?: string,
) {
  await api('/users/employees', {
    method: 'POST',
    body: employee,
    accessToken,
  });
}

/**
 * Só aceita o id do próprio usuário do token. `null` indica que ele não é
 * funcionário: é a única forma de saber o papel de um usuário.
 */
export async function findEmployee(id: string, accessToken: string) {
  try {
    return await api<Employee>(`/users/employees/${encodeURIComponent(id)}`, {
      accessToken,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;

    throw error;
  }
}
