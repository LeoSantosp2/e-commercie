'use client';

import { AccountForm } from '@/components/account-form';

import { registerCustomer } from './actions';
import { REGISTER_FIELDS } from './register-fields';

export function RegisterForm() {
  return (
    <AccountForm
      fields={REGISTER_FIELDS}
      action={registerCustomer}
      submitLabel="Criar conta"
      pendingLabel="Criando conta..."
      successMessage="Conta criada. Agora é só entrar com seu email e senha."
    />
  );
}
