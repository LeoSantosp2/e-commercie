'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

interface RetryButtonProps {
  /** Por padrão, busca de novo os dados da página no servidor. */
  onRetry?: () => Promise<void>;
}

export function RetryButton({ onRetry }: RetryButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(onRetry ?? (() => router.refresh()))}
      className="bg-foreground text-background h-11 rounded-full px-[22px] font-semibold"
    >
      {isPending ? 'Carregando...' : 'Tentar novamente'}
    </button>
  );
}
