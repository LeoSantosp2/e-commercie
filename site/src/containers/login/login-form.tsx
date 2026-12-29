'use client';

import Link from 'next/link';

import { AccountForm } from '@/components/account-form';

import { loginCustomer } from './actions';
import { LOGIN_FIELDS } from './login-fields';

export function LoginForm() {
  return (
    <AccountForm
      fields={LOGIN_FIELDS}
      action={loginCustomer}
      submitLabel="Entrar"
      pendingLabel="Entrando..."
      successMessage={
        <>
          Tudo certo, você entrou na sua conta.{' '}
          <Link
            href="/"
            className="text-accent font-semibold underline underline-offset-4"
          >
            Ir para a loja
          </Link>
        </>
      }
    />
  );
}
