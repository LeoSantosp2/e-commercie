import { AccountLayout } from '@/components/account-layout';

import { NewPasswordFields } from './new-password-fields';
import { RecoveryForm } from './recovery-form';

export function NewPasswordContainer() {
  return (
    <AccountLayout
      title="Crie uma senha nova"
      description="Ela substitui a senha antiga."
      className="min-h-[max(860px,100dvh)]"
    >
      <RecoveryForm
        nextPath="/esqueci-minha-senha/senha-alterada"
        submitLabel="Salvar senha"
      >
        <NewPasswordFields />
      </RecoveryForm>
    </AccountLayout>
  );
}
