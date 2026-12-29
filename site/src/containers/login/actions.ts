'use server';

import { login } from '@/services/auth';
import {
  getFormErrors,
  hasErrors,
  readFormValues,
  type FormResult,
} from '@/utils/form-fields';
import { LOGIN_FIELDS } from '@/utils/login-fields';
import { endSession, saveSession } from '@/utils/session';
import { toFormFailure } from '@/utils/to-form-failure';

/**
 * Entra na conta e guarda os tokens em cookies. Eles não fazem parte do
 * resultado, que vai para o navegador.
 */
export async function loginCustomer(data: unknown): Promise<FormResult> {
  const values = readFormValues(LOGIN_FIELDS, data);
  const errors = getFormErrors(LOGIN_FIELDS, values);

  if (hasErrors(errors)) return { status: 'invalid', errors };

  try {
    const tokens = await login(values);
    // Uma aba antiga pode enviar o formulário com outra sessão aberta
    await endSession();
    await saveSession(tokens);

    return { status: 'success' };
  } catch (error) {
    return toFormFailure(error, LOGIN_FIELDS, 'Falha ao entrar na conta');
  }
}
