import { AccountLayout } from '@/components/account-layout';
import { AccountLinks } from '@/components/account-layout/account-links';

import { LoginForm } from './login-form';

export function LoginContainer() {
  return (
    <AccountLayout
      title="Acesse sua conta"
      className="min-h-[max(860px,100dvh)]"
    >
      <LoginForm />
      <AccountLinks
        question="Não tem conta?"
        label="Cadastre-se"
        href="/cadastro"
      />
    </AccountLayout>
  );
}
