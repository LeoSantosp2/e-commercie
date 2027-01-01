import Form from 'next/form';

import { AccountLinks } from '@/components/account-layout/account-links';

interface RecoveryFormProps {
  /** Endereço da próxima tela. */
  nextPath: string;
  submitLabel: string;
  /** Campos sem `name`, para que o que foi digitado não vá para a URL. */
  children: React.ReactNode;
}

/**
 * Só leva à próxima tela: a API ainda não tem como recuperar a senha. Quando
 * tiver, a validação e a Server Action entram aqui.
 */
export function RecoveryForm({
  nextPath,
  submitLabel,
  children,
}: RecoveryFormProps) {
  return (
    <>
      <Form action={nextPath} noValidate className="flex flex-col gap-[18px]">
        {children}
        <button
          type="submit"
          className="bg-accent text-accent-foreground mt-2.5 h-14 rounded-full text-lg font-semibold"
        >
          {submitLabel}
        </button>
      </Form>
      <AccountLinks
        question="Lembrou a senha?"
        label="Entrar"
        href="/login"
        hasPasswordLink={false}
      />
    </>
  );
}
