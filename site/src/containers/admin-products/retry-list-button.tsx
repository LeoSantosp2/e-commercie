'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { RetryButton } from '@/components/retry-button';

import { focusListTitle } from './product-list-section';

interface RetryListButtonProps {
  /** A função que o `error.tsx` recebe. */
  reset?: () => void;
}

/**
 * Busca de novo só a página, onde está a lista. `router.refresh` também buscaria
 * o layout: se ele falhasse, o que foi digitado no cadastro se perderia.
 */
export function RetryListButton({ reset }: RetryListButtonProps) {
  const router = useRouter();
  const wasUsed = useRef(false);

  useEffect(
    () => () => {
      // Após um erro da página, o título com o foco some junto com o botão
      if (wasUsed.current && document.activeElement === document.body) {
        focusListTitle({ preventScroll: true });
      }
    },
    [],
  );

  return (
    <RetryButton
      onRetry={async () => {
        wasUsed.current = true;
        // O botão é desativado e depois some, e o foco se perderia
        focusListTitle({ preventScroll: true });

        const { pathname, search } = window.location;
        router.replace(pathname + search, { scroll: false });
        reset?.();
      }}
    />
  );
}
