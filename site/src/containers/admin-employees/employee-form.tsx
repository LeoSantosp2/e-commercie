'use client';

import { AccountForm } from '@/components/account-form';

import { addEmployee } from './actions';
import { EMPLOYEE_FIELDS } from './employee-fields';

export function EmployeeForm() {
  return (
    <AccountForm
      fields={EMPLOYEE_FIELDS}
      action={addEmployee}
      submitLabel="Cadastrar funcionário"
      pendingLabel="Cadastrando..."
      successMessage={({ name }) =>
        `Cadastro de ${name} concluído. O acesso é com esse email e senha.`
      }
    />
  );
}
