import Link from 'next/link';

import { HangingTag } from '@/components/hanging-tag';

import type { CartLine } from './cart-line';
import { SummaryItems } from './summary-items';
import { Total } from './total';

interface SummaryProps {
  lines: CartLine[];
  onRetry: () => Promise<void>;
}

export function Summary({ lines, onRetry }: SummaryProps) {
  return (
    <HangingTag size="md">
      <h2 id="cart-summary" tabIndex={-1} className="text-3xl font-semibold">
        Resumo
      </h2>
      <SummaryItems lines={lines}>
        <li className="flex justify-between gap-4 py-[7px]">
          <span>Frete</span>
          <span className="text-right font-semibold">
            Calculado na próxima etapa
          </span>
        </li>
      </SummaryItems>
      <div className="border-muted flex flex-col gap-[18px] border-t-2 border-dashed pt-[18px]">
        <Total lines={lines} onRetry={onRetry}>
          <Link
            href="/finalizar-compra"
            className="bg-accent text-accent-foreground flex h-[60px] items-center justify-center rounded-full text-lg font-semibold"
          >
            Finalizar compra
          </Link>
        </Total>
      </div>
      <Link
        href="/"
        className="text-accent inline-flex min-h-11 items-center justify-center font-semibold"
      >
        Continuar comprando
      </Link>
    </HangingTag>
  );
}
