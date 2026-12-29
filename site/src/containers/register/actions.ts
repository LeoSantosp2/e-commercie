'use server';

import { ApiError } from '@/services/api';
import { createCustomer } from '@/services/customers';

import {
  getRegisterErrors,
  hasErrors,
  readRegisterValues,
  REGISTER_FIELDS,
  type RegisterErrors,
} from './register-fields';

export type RegisterResult =
  | { status: 'created' }
  | { status: 'invalid'; errors: RegisterErrors }
  | { status: 'failed'; message: string };

/** Campos recusados pela API, cuja validação pode ser mais rígida que a nossa. */
function getRejectedFields({ details }: ApiError): RegisterErrors {
  if (!Array.isArray(details)) return {};

  const paths = details.map((detail) => detail?.path?.[0]);

  return Object.fromEntries(
    REGISTER_FIELDS.filter(({ name }) => paths.includes(name)).map(
      ({ name, error }) => [name, error],
    ),
  );
}

/**
 * Cria a conta do cliente. Qualquer pessoa pode chamar esta função com qualquer
 * valor, então os campos são validados de novo aqui.
 */
export async function registerCustomer(data: unknown): Promise<RegisterResult> {
  const values = readRegisterValues(
    data instanceof FormData ? data : new FormData(),
  );
  const errors = getRegisterErrors(values);

  if (hasErrors(errors)) return { status: 'invalid', errors };

  try {
    const { name, email, password } = values;
    await createCustomer({ name, email, password });

    return { status: 'created' };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;

    // O CPF não é enviado: o único conflito possível é o email já cadastrado
    if (error.status === 409) {
      return { status: 'invalid', errors: { email: error.message } };
    }

    const rejected = getRejectedFields(error);
    if (hasErrors(rejected)) return { status: 'invalid', errors: rejected };

    if (error.status >= 500) console.error('Falha ao criar a conta:', error);

    return { status: 'failed', message: error.message };
  }
}
