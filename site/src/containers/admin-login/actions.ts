'use server';

import { login } from '@/services/auth';
import { findEmployee } from '@/services/employees';
import {
  getFormErrors,
  hasErrors,
  readFormValues,
  type FormResult,
} from '@/utils/form-fields';
import { LOGIN_FIELDS } from '@/utils/login-fields';
import { endSession, saveSession } from '@/utils/session';
import { revokeSession } from '@/utils/session-renewal';
import { toFormFailure } from '@/utils/to-form-failure';

/**
 * A API aceita o login de clientes e de funcionários. A sessão só é guardada
 * depois de confirmar o papel: até lá, a que já existia não muda.
 */
export async function loginEmployee(data: unknown): Promise<FormResult> {
  const values = readFormValues(LOGIN_FIELDS, data);
  const errors = getFormErrors(LOGIN_FIELDS, values);

  if (hasErrors(errors)) return { status: 'invalid', errors };

  try {
    const { id, ...tokens } = await login(values);
    let isEmployee = false;

    try {
      isEmployee = Boolean(await findEmployee(id, tokens.accessToken));
    } finally {
      // Também quando a consulta falha: ninguém vai usar estes tokens
      if (!isEmployee) await revokeSession(tokens.refreshToken);
    }

    if (!isEmployee) {
      return { status: 'failed', message: 'Esta conta não é de funcionário.' };
    }

    await endSession();
    await saveSession(tokens);

    return { status: 'success' };
  } catch (error) {
    return toFormFailure(
      error,
      LOGIN_FIELDS,
      'Falha ao entrar na área do funcionário',
    );
  }
}
