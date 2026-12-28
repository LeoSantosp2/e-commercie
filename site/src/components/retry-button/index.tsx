'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

/** Busca de novo os dados da página no servidor. */
export function RetryButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(() => router.refresh())}
      className="bg-foreground text-background h-11 rounded-full px-[22px] font-semibold"
    >
      {isPending ? 'Carregando...' : 'Tentar novamente'}
    </button>
  );
}
