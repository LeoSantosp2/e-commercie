import 'server-only';

import type { Customer, CustomerChanges } from '@/types/customer';

import { api, ApiError } from './api';

interface NewCustomer {
  name: string;
  email: string;
  password: string;
}

/** Falha com 409 se o email já tiver conta e com 429 após muitas tentativas. */
export async function createCustomer(customer: NewCustomer) {
  await api('/users/customers', { method: 'POST', body: customer });
}

/**
 * Só aceita o id do próprio usuário do token. `null` indica que ele não é
 * cliente. Os endereços vêm do mais antigo para o mais novo.
 */
export async function findCustomer(id: string, accessToken: string) {
  try {
    const customer = await api<Customer>(
      `/users/customers/${encodeURIComponent(id)}`,
      { accessToken },
    );
    customer.addresses.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    return customer;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;

    throw error;
  }
}

/**
 * Só para o próprio cliente. Um campo opcional não enviado é apagado. Falha com
 * 409 se o CPF já for de outro cliente.
 */
export function updateCustomer(
  id: string,
  changes: CustomerChanges,
  accessToken: string,
) {
  return api<void>(`/users/customers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: changes,
    accessToken,
  });
}
