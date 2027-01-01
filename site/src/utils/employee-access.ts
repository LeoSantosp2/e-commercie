import 'server-only';

import { redirect } from 'next/navigation';
import { cache } from 'react';

import { ApiError } from '@/services/api';
import { findEmployee } from '@/services/employees';

import { loadUser } from './user-access';

/**
 * O funcionário logado, ou `null` para visitantes e clientes. Falha se a API não
 * puder confirmar. Uma única chamada por página, mesmo que usado várias vezes.
 */
export const loadEmployee = cache(async () => {
  const user = await loadUser();
  if (!user) return null;

  try {
    return await findEmployee(user.id, user.accessToken);
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      return null;
    }

    throw error;
  }
});

/**
 * Obrigatório em toda página e Server Action da administração, antes de
 * qualquer outra coisa. Um layout não basta: ele não é renderizado de novo a
 * cada navegação. Quem não é funcionário vai para o login. Se a API falhar, o
 * erro impede o acesso, e `app/admin/error.tsx` permite tentar de novo.
 */
export async function requireEmployee() {
  const employee = await loadEmployee();
  if (!employee) redirect('/admin/login');

  return employee;
}
