import Link from 'next/link';

import { ProductPhoto } from '@/components/product-photo';
import { formatPrice } from '@/utils/format-price';

import {
  formatPieces,
  getLineId,
  getLineLabel,
  getLineName,
  type CartLine,
} from './cart-line';
import { QuantityControl } from './quantity-control';

interface CartItemRowProps {
  line: CartLine;
  onChangeQuantity: (quantity: number) => void;
  /** Reduz a quantidade ao estoque atual. */
  onAdjust: (stock: number) => void;
  onRemove: () => void;
}

const LINK_BUTTON = 'h-11 font-medium underline underline-offset-4';

function getProblem(line: CartLine) {
  switch (line.status) {
    case 'failed':
      return 'Não foi possível carregar esta peça agora.';
    case 'not-found':
      return 'Esta peça não é mais vendida e está fora do total.';
    case 'sold-out':
      return 'Este tamanho esgotou e está fora do total.';
    case 'insufficient-stock':
      return line.stock === 1
        ? 'Só resta 1 peça neste tamanho. Ajuste a quantidade para incluir no total.'
        : `Só restam ${line.stock} peças neste tamanho. Ajuste a quantidade para incluir no total.`;
  }
}

export function CartItemRow({
  line,
  onChangeQuantity,
  onAdjust,
  onRemove,
}: CartItemRowProps) {
  const product = 'product' in line ? line.product : undefined;
  const label = getLineLabel(line);
  const problem = getProblem(line);

  return (
    // Recebe o foco quando a linha vizinha é removida
    <li id={getLineId(line)} tabIndex={-1} className="group">
      <div className="h-2.5 bg-(--rail) group-first:hidden" />
      <div className="flex gap-[clamp(12px,2.5vw,36px)] pb-5">
        <div className="w-[clamp(120px,17.5vw,250px)] flex-none">
          <ProductPhoto image={product?.image} className="w-full" />
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-3.5 pt-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xl leading-tight font-semibold tracking-[-0.015em] wrap-anywhere">
              {product ? (
                <Link href={`/produto/${line.productId}`}>{product.name}</Link>
              ) : (
                getLineName(line)
              )}
            </span>
            <span>Tamanho {line.size}</span>
            {problem && (
              <p className="text-danger mt-1.5 font-medium">{problem}</p>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
              {(line.status === 'available' ||
                line.status === 'insufficient-stock') && (
                <QuantityControl
                  quantity={line.quantity}
                  stock={line.stock}
                  label={label}
                  onChange={onChangeQuantity}
                />
              )}
              {line.status === 'insufficient-stock' && (
                <button
                  type="button"
                  aria-label={`Ajustar para ${formatPieces(line.stock)}: ${label}`}
                  onClick={() => onAdjust(line.stock)}
                  className={LINK_BUTTON}
                >
                  Ajustar para {formatPieces(line.stock)}
                </button>
              )}
              <button
                type="button"
                aria-label={`Remover ${label}`}
                onClick={onRemove}
                className={LINK_BUTTON}
              >
                Remover
              </button>
            </div>
            {line.status === 'available' && line.quantity === line.stock && (
              <span className="text-sm">Quantidade máxima em estoque</span>
            )}
          </div>
          {line.status === 'available' && (
            <div className="flex flex-col gap-1.5">
              <span className="bg-field self-start py-[13px] pr-[18px] pl-[26px] text-2xl leading-none font-bold whitespace-nowrap [clip-path:polygon(16px_0,100%_0,100%_100%,16px_100%,0_calc(100%-15px),0_15px)]">
                {formatPrice(line.product.price * line.quantity)}
              </span>
              {line.quantity > 1 && (
                <span className="text-sm">
                  {formatPrice(line.product.price)} cada
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
