import { RetryButton } from '@/components/retry-button';
import { formatPrice } from '@/utils/format-price';

import { getLinesTotal, type CartLine } from './cart-line';

interface TotalProps {
  lines: CartLine[];
  /** Em centavos, somado às peças. */
  shipping?: number;
  onRetry: () => Promise<void>;
  /** O que só aparece com o total calculado. */
  children: React.ReactNode;
}

export function Total({ lines, shipping = 0, onRetry, children }: TotalProps) {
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

  const linesTotal = getLinesTotal(lines);
  if (linesTotal === undefined) {
    return <p className="font-medium">Calculando o total...</p>;
  }

  const total = linesTotal + shipping;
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
      {children}
    </>
  );
}
