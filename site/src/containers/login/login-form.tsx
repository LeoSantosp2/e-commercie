'use client';

import { useRouter } from 'next/navigation';

import { AccountForm } from '@/components/account-form';
import type { LoginDestination } from '@/utils/login-destination';
import { LOGIN_FIELDS } from '@/utils/login-fields';

import { loginCustomer } from './actions';

/** O destino já chega validado pelo servidor. */
export function LoginForm({ destination }: { destination?: LoginDestination }) {
  const router = useRouter();

  return (
    <AccountForm
      fields={LOGIN_FIELDS}
      action={loginCustomer}
      submitLabel="Entrar"
      pendingLabel="Entrando..."
      successMessage="Tudo certo, você entrou na sua conta."
      // `replace`: o botão voltar do navegador não retorna ao formulário
      onSuccess={() => router.replace(destination ?? '/')}
    />
  );
}
