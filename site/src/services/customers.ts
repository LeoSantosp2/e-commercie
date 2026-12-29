import 'server-only';

import { api } from './api';

interface NewCustomer {
  name: string;
  email: string;
  password: string;
}

/** Falha com 409 se o email já tiver conta e com 429 após muitas tentativas. */
export async function createCustomer(customer: NewCustomer) {
  await api('/users/customers', { method: 'POST', body: customer });
}
