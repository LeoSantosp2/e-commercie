import { formatPrice } from '@/utils/format-price';

import { getLineId, getLineLabel, type CartLine } from './cart-line';

interface SummaryRowProps {
  label: string;
  /** Em centavos. */
  price: number;
}

interface SummaryItemsProps {
  lines: CartLine[];
  /** Linhas depois das peças, como a do frete. */
  children?: React.ReactNode;
}

export function SummaryRow({ label, price }: SummaryRowProps) {
  return (
    <li className="flex justify-between gap-4 py-[7px]">
      <span className="min-w-0 wrap-anywhere">{label}</span>
      <span className="font-semibold whitespace-nowrap">
        {formatPrice(price)}
      </span>
    </li>
  );
}

/** As peças que entram no total e, à parte, as que ficam fora dele. */
export function SummaryItems({ lines, children }: SummaryItemsProps) {
  const excludedLines = lines.filter(({ status }) =>
    ['not-found', 'sold-out', 'insufficient-stock'].includes(status),
  );

  return (
    <>
      <ul>
        {lines.map(
          (line) =>
            line.status === 'available' && (
              <SummaryRow
                key={getLineId(line)}
                label={`${line.quantity} x ${line.product.name}`}
                price={line.product.price * line.quantity}
              />
            ),
        )}
        {children}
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
    </>
  );
}
