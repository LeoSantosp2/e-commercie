import 'server-only';

import { redirect } from 'next/navigation';

import { ApiError } from '@/services/api';
import { findCustomer } from '@/services/customers';

import {
  buildRejectedSessionPath,
  type LoginDestination,
} from './login-destination';
import { requireUser } from './user-access';

/**
 * O cliente logado, com os endereços. `customer` é `null` para um funcionário
 * que não é cliente. Visitantes vão para o login, que depois abre `destination`.
 */
export async function loadCustomer(destination?: LoginDestination) {
  const { id, accessToken } = await requireUser(destination);

  try {
    return { customer: await findCustomer(id, accessToken) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(destination ? buildRejectedSessionPath(destination) : '/login');
    }

    throw error;
  }
}
