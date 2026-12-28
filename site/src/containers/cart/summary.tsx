import Link from 'next/link';

import { HangingTag } from '@/components/hanging-tag';
import { RetryButton } from '@/components/retry-button';
import { formatPrice } from '@/utils/format-price';

import { getLineId, getLineLabel, type CartLine } from './cart-line';
import { CheckoutButton } from './checkout-button';

interface SummaryProps {
  lines: CartLine[];
  onRetry: () => Promise<void>;
}

function Total({ lines, onRetry }: SummaryProps) {
  // Com uma peça sem resposta da API, qualquer total estaria errado
  if (lines.some(({ status }) => status === 'failed')) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="font-medium">
          Algumas peças não foram carregadas. O total aparece quando todas
          estiverem aqui.
        </p>
        <RetryButton onRetry={onRetry} />
      </div>
    );
  }

  if (lines.some(({ status }) => status === 'loading')) {
    return <p className="font-medium">Calculando o total...</p>;
  }

  const total = lines.reduce(
    (sum, line) =>
      line.status === 'available'
        ? sum + line.product.price * line.quantity
        : sum,
    0,
  );
  // A partir de R$ 10.000,00, o tamanho do design não cabe na etiqueta
  const totalSize = total < 1_000_000 ? 'text-price-total' : 'text-title-sm';

  return (
    <>
      <p
        aria-live="polite"
        aria-atomic="true"
        className="flex flex-col gap-1 wrap-anywhere"
      >
        <span className="font-semibold">Total</span>{' '}
        <span className={`${totalSize} font-bold`}>{formatPrice(total)}</span>
      </p>
      <CheckoutButton />
    </>
  );
}

export function Summary({ lines, onRetry }: SummaryProps) {
  const excludedLines = lines.filter(({ status }) =>
    ['not-found', 'sold-out', 'insufficient-stock'].includes(status),
  );

  return (
    <HangingTag size="md">
      <h2 id="cart-summary" tabIndex={-1} className="text-3xl font-semibold">
        Resumo
      </h2>
      <ul>
        {lines.map(
          (line) =>
            line.status === 'available' && (
              <li
                key={getLineId(line)}
                className="flex justify-between gap-4 py-[7px]"
              >
                <span className="min-w-0 wrap-anywhere">
                  {line.quantity} x {line.product.name}
                </span>
                <span className="font-semibold whitespace-nowrap">
                  {formatPrice(line.product.price * line.quantity)}
                </span>
              </li>
            ),
        )}
      </ul>
      {excludedLines.length > 0 && (
        <div className="wrap-anywhere">
          <h3 className="text-danger font-semibold">Fora do total</h3>
          <ul>
            {excludedLines.map((line) => (
              <li key={getLineId(line)} className="py-[7px]">
                {getLineLabel(line)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="border-muted flex flex-col gap-[18px] border-t-2 border-dashed pt-[18px]">
        <Total lines={lines} onRetry={onRetry} />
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
