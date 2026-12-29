import 'server-only';

import { ApiError } from '@/services/api';

import { hasErrors, type FormField, type FormResult } from './form-fields';
import { logFailure } from './log-failure';

/**
 * Transforma uma falha da API no resultado do formulário. Outros erros são
 * relançados.
 */
export function toFormFailure<Name extends string>(
  error: unknown,
  fields: FormField<Name>[],
  failure: string,
): FormResult {
  if (!(error instanceof ApiError)) throw error;

  // A validação da API pode ser mais rígida que a nossa
  if (Array.isArray(error.details)) {
    const paths = error.details.map((detail) => detail?.path?.[0]);
    const errors = Object.fromEntries(
      fields
        .filter(({ name }) => paths.includes(name))
        .map((field) => [field.name, field.error]),
    );

    if (hasErrors(errors)) return { status: 'invalid', errors };
  }

  if (error.status >= 500) logFailure(failure, error);

  return { status: 'failed', message: error.message };
}
