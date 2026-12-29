'use client';

import { useActionState } from 'react';

import { logoutCustomer } from './actions';

interface LogoutButtonProps {
  className: string;
  action?: () => Promise<void>;
}

export function LogoutButton({
  className,
  action = logoutCustomer,
}: LogoutButtonProps) {
  const [, formAction, isPending] = useActionState(async () => {
    // Sem resposta do site, o botão continua ali para tentar de novo
    await action().catch(() => undefined);
  }, undefined);

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={isPending}
        className={`${className} disabled:cursor-not-allowed disabled:opacity-70`}
      >
        Sair
      </button>
    </form>
  );
}
