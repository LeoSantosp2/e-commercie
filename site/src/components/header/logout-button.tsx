'use client';

import { useActionState } from 'react';

import { logoutCustomer } from './actions';

export function LogoutButton({ className }: { className: string }) {
  const [, formAction, isPending] = useActionState(async () => {
    // Sem resposta do site, o botão continua ali para tentar de novo
    await logoutCustomer().catch(() => undefined);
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
