import { AccountField } from '@/components/account-form/account-field';
import { AccountLayout } from '@/components/account-layout';

import { RecoveryForm } from './recovery-form';

export function ForgotPasswordContainer() {
  return (
    <AccountLayout
      title="Esqueceu a senha?"
      description="Digite o email da sua conta. Você recebe um link para criar uma senha nova."
      className="min-h-[max(860px,100dvh)]"
    >
      <RecoveryForm
        nextPath="/esqueci-minha-senha/email-enviado"
        submitLabel="Enviar link"
      >
        <AccountField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
        />
      </RecoveryForm>
    </AccountLayout>
  );
}
