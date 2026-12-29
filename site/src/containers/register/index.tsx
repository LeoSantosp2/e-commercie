import { AccountLayout } from '@/components/account-layout';
import { AccountLinks } from '@/components/account-layout/account-links';

import { RegisterForm } from './register-form';

export function RegisterContainer() {
  return (
    <AccountLayout
      title="Crie sua conta"
      className="min-h-[max(1010px,100dvh)]"
    >
      <RegisterForm />
      <AccountLinks question="Já tem conta?" label="Entrar" href="/login" />
    </AccountLayout>
  );
}
