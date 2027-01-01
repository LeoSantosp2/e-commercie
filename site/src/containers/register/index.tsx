import { AccountLayout } from '@/components/account-layout';
import { AccountLinks } from '@/components/account-layout/account-links';
import {
  buildAccessPath,
  type LoginDestination,
} from '@/utils/login-destination';

import { RegisterForm } from './register-form';

interface RegisterContainerProps {
  /** Página aberta depois do login, que vem depois do cadastro. */
  destination?: LoginDestination;
}

export function RegisterContainer({ destination }: RegisterContainerProps) {
  return (
    <AccountLayout
      title="Crie sua conta"
      className="min-h-[max(1010px,100dvh)]"
    >
      <RegisterForm />
      <AccountLinks
        question="Já tem conta?"
        label="Entrar"
        href={buildAccessPath('/login', destination)}
      />
    </AccountLayout>
  );
}
