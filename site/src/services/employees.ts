import 'server-only';

import type { Employee } from '@/types/employee';

import { api, ApiError } from './api';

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
