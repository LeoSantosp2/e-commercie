import 'server-only';

import type { NewAddress } from '@/types/customer';

import { api } from './api';

// Só para o próprio cliente. Falham com 403 se o usuário não for cliente. A
// leitura vem com o cliente, em `findCustomer`

function buildPath(customerId: string, addressId?: string) {
  const path = `/users/customers/${encodeURIComponent(customerId)}/addresses`;

  return addressId ? `${path}/${encodeURIComponent(addressId)}` : path;
}

export async function createAddress(
  customerId: string,
  address: NewAddress,
  accessToken: string,
) {
  await api(buildPath(customerId), {
    method: 'POST',
    body: address,
    accessToken,
  });
}

/** O complemento não enviado é apagado. */
export function updateAddress(
  customerId: string,
  addressId: string,
  address: NewAddress,
  accessToken: string,
) {
  return api<void>(buildPath(customerId, addressId), {
    method: 'PUT',
    body: address,
    accessToken,
  });
}

export function deleteAddress(
  customerId: string,
  addressId: string,
  accessToken: string,
) {
  return api<void>(buildPath(customerId, addressId), {
    method: 'DELETE',
    accessToken,
  });
}
