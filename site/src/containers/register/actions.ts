'use server';

import { ApiError } from '@/services/api';
import { createCustomer } from '@/services/customers';
import {
  getFormErrors,
  hasErrors,
  readFormValues,
  type FormResult,
} from '@/utils/form-fields';
import { toFormFailure } from '@/utils/to-form-failure';

import { REGISTER_FIELDS } from './register-fields';

/**
 * Cria a conta do cliente. Qualquer pessoa pode chamar esta função com qualquer
 * valor, então os campos são validados de novo aqui.
 */
export async function registerCustomer(data: unknown): Promise<FormResult> {
  const values = readFormValues(REGISTER_FIELDS, data);
  const errors = getFormErrors(REGISTER_FIELDS, values);

  if (hasErrors(errors)) return { status: 'invalid', errors };

  try {
    const { name, email, password } = values;
    await createCustomer({ name, email, password });

    return { status: 'success' };
  } catch (error) {
    // O CPF não é enviado: o único conflito possível é o email já cadastrado
    if (error instanceof ApiError && error.status === 409) {
      return { status: 'invalid', errors: { email: error.message } };
    }

    return toFormFailure(error, REGISTER_FIELDS, 'Falha ao criar a conta');
  }
}
