'use client';

import { useRouter } from 'next/navigation';

import { AccountForm } from '@/components/account-form';
import { LOGIN_FIELDS } from '@/utils/login-fields';

import { loginEmployee } from './actions';

export function AdminLoginForm() {
  const router = useRouter();

  return (
    <AccountForm
      fields={LOGIN_FIELDS}
      action={loginEmployee}
      submitLabel="Entrar"
      pendingLabel="Entrando..."
      successMessage="Acesso liberado."
      onSuccess={() => router.replace('/admin/produtos')}
    />
  );
}
