import { AccountLayout } from '@/components/account-layout';
import { AccountLinks } from '@/components/account-layout/account-links';
import {
  buildAccessPath,
  isProductDestination,
  type LoginDestination,
} from '@/utils/login-destination';

import { LoginForm } from './login-form';

interface LoginContainerProps {
  /** Página aberta depois do login. Sem isto, é a inicial. */
  destination?: LoginDestination;
}

export function LoginContainer({ destination }: LoginContainerProps) {
  return (
    <AccountLayout
      title="Acesse sua conta"
      description={
        isProductDestination(destination)
          ? 'Entre na sua conta para avaliar a peça.'
          : undefined
      }
      className="min-h-[max(860px,100dvh)]"
    >
      <LoginForm destination={destination} />
      <AccountLinks
        question="Não tem conta?"
        label="Cadastre-se"
        href={buildAccessPath('/cadastro', destination)}
      />
    </AccountLayout>
  );
}
