import Link from 'next/link';
import { useEffect, useRef } from 'react';

import { formatPieces } from '@/containers/cart/cart-line';
import { getAddressTitle, toAddressValues } from '@/containers/profile/address';
import type { Address } from '@/types/customer';
import { formatPrice } from '@/utils/format-price';

import type { PaymentMethod } from './payment';
import { RailSection } from './rail-section';
import { SampleCode } from './sample-code';
import type { ShippingOption } from './shipping';

/** As escolhas no momento da confirmação. Os dados do cartão ficam de fora. */
export interface SimulatedOrder {
  method: PaymentMethod;
  pieces: number;
  /** Em centavos. */
  total: number;
  address: Address;
  shipping: ShippingOption;
}

const SUBTITLE_CLASSES =
  'text-xl leading-[1.3] font-semibold tracking-[-0.02em]';

/**
 * No design, esta tela confirma o pedido. A API não tem pedidos nem pagamento,
 * então ela diz que nada foi feito, e o carrinho continua como estava.
 */
export function Confirmation({ order }: { order: SimulatedOrder }) {
  const { method, pieces, total, shipping } = order;
  const address = toAddressValues(order.address);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // O botão usado sumiu, e no celular ele ficava no fim da página
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="px-gutter pt-6 pb-16">
      <div className="mx-auto max-w-[860px]">
        <RailSection label="Resultado da simulação">
          <div className="flex flex-col gap-4 pt-2">
            <h1
              ref={titleRef}
              tabIndex={-1}
              className="text-title-lg font-semibold outline-hidden"
            >
              Nenhum pedido foi feito
            </h1>
            <p className="max-w-[46ch] text-lg">
              Esta loja ainda não recebe pedidos nem pagamentos. Nada foi
              cobrado, e suas peças continuam no carrinho.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-14 gap-y-7 pt-2">
            {method !== 'card' && (
              <div className="min-w-0 flex-[1_1_300px]">
                <SampleCode method={method} />
              </div>
            )}
            <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-[22px] wrap-anywhere">
              <div>
                <h2 className={SUBTITLE_CLASSES}>Compra simulada</h2>
                <p className="mt-1.5">
                  {formatPieces(pieces)}, {formatPrice(total)}
                </p>
              </div>
              <div>
                <h2 className={SUBTITLE_CLASSES}>Entrega</h2>
                <p className="mt-1.5">{getAddressTitle(address)}</p>
                <p>
                  {[address.neighborhood, address.city, address.state]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                <p>
                  {shipping.name}, até {shipping.days} dias úteis
                </p>
              </div>
              <Link
                href="/"
                className="text-accent inline-flex min-h-11 items-center self-start font-semibold"
              >
                Voltar à loja
              </Link>
            </div>
          </div>
        </RailSection>
      </div>
    </div>
  );
}
