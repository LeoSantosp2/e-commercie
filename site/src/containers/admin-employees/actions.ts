'use server';

import { ApiError } from '@/services/api';
import { createEmployee } from '@/services/employees';
import {
  getFormErrors,
  hasErrors,
  readFormValues,
  REQUEST_ERROR,
  type FormResult,
} from '@/utils/form-fields';
import { runAsEmployee } from '@/utils/run-as-employee';

import { EMPLOYEE_FIELDS } from './employee-fields';

export async function addEmployee(data: unknown): Promise<FormResult> {
  const result = await runAsEmployee<FormResult>(
    async (accessToken) => {
      const values = readFormValues(EMPLOYEE_FIELDS, data);
      const errors = getFormErrors(EMPLOYEE_FIELDS, values);

      if (hasErrors(errors)) return { status: 'invalid', errors };

      try {
        const { name, email, password } = values;
        await createEmployee({ name, email, password }, accessToken);

        return { status: 'success' };
      } catch (error) {
        // O email pode ser de outro funcionário ou de um cliente
        if (error instanceof ApiError && error.status === 409) {
          return { status: 'invalid', errors: { email: error.message } };
        }

        throw error;
      }
    },
    EMPLOYEE_FIELDS,
    'Falha ao cadastrar o funcionário',
  );

  // Um cadastro não procura nada: um 404 indica que a API não está disponível
  return result.status === 'not-found' ? REQUEST_ERROR : result;
}
