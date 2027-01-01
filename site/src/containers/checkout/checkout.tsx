'use client';

import Link from 'next/link';
import { useState } from 'react';

import { Notice } from '@/components/notice';
import { RetryButton } from '@/components/retry-button';
import { countPieces, getLinesTotal } from '@/containers/cart/cart-line';
import { EmptyCart } from '@/containers/cart/empty-cart';
import { SummaryItems, SummaryRow } from '@/containers/cart/summary-items';
import { Total } from '@/containers/cart/total';
import { useCartLines } from '@/containers/cart/use-cart-lines';
import type { Address } from '@/types/customer';
import { getFormErrors } from '@/utils/form-fields';
import { formatPrice } from '@/utils/format-price';

import { CARD_FIELDS, EMPTY_CARD } from './card';
import { CHECKOUT_TITLE_ID, CheckoutHeading } from './checkout-heading';
import { Confirmation, type SimulatedOrder } from './confirmation';
import { ADDRESS_FORM_ID, Delivery } from './delivery';
import { getCardFieldId, Payment, type PaymentMethod } from './payment';
import { RailSection } from './rail-section';
import { SHIPPING_OPTIONS } from './shipping';

/** No lugar do id, que a API não informa ao cadastrar: o último da lista. */
const NEWEST_ADDRESS = 'newest';
const SUMMARY_ID = 'checkout-summary';

/**
 * As etapas finais da compra, sem enviar nada: a API não tem pedidos, frete nem
 * pagamento. Só um endereço novo é salvo, no cadastro do cliente.
 */
export function Checkout({ addresses }: { addresses: Address[] }) {
  const { lines, retry } = useCartLines();
  const [addressId, setAddressId] = useState<string>();
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [shipping, setShipping] = useState(SHIPPING_OPTIONS[0]);
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [card, setCard] = useState(EMPTY_CARD);
  const [wasCardSubmitted, setWasCardSubmitted] = useState(false);
  const [installments, setInstallments] = useState(1);
  /** O que falta para confirmar. */
  const [problem, setProblem] = useState<string>();
  const [order, setOrder] = useState<SimulatedOrder>();

  const address =
    addressId === NEWEST_ADDRESS
      ? addresses.at(-1)
      : (addresses.find(({ id }) => id === addressId) ?? addresses[0]);
  const cardErrors = getFormErrors(CARD_FIELDS, card);

  const availableLines =
    lines?.filter(({ status }) => status === 'available') ?? [];
  const linesTotal = lines && getLinesTotal(lines);
  const total =
    linesTotal === undefined ? undefined : linesTotal + shipping.price;

  async function handleRetry(focusId: string) {
    await retry();
    // O botão perde o foco ao ser desativado
    if (document.activeElement === document.body) {
      document.getElementById(focusId)?.focus();
    }
  }

  function handleConfirm() {
    if (!address || isAddingAddress) {
      setProblem(
        address
          ? 'Salve ou cancele o novo endereço para continuar.'
          : 'Salve um endereço de entrega para continuar.',
      );
      document
        .querySelector<HTMLInputElement>(`#${ADDRESS_FORM_ID} input`)
        ?.focus();
      return;
    }

    const invalidField =
      method === 'card' && CARD_FIELDS.find(({ name }) => cardErrors[name]);
    if (invalidField) {
      setWasCardSubmitted(true);
      setProblem('Confira os dados do cartão.');
      document.getElementById(getCardFieldId(invalidField.name))?.focus();
      return;
    }

    // O botão só aparece com o total calculado
    if (total === undefined) return;

    setCard(EMPTY_CARD);
    setOrder({
      method,
      pieces: countPieces(availableLines),
      total,
      address,
      shipping,
    });
  }

  function getConfirmLabel() {
    switch (method) {
      case 'pix':
        return 'Gerar código Pix';
      case 'boleto':
        return 'Gerar boleto';
      case 'card':
        return `Pagar ${formatPrice(total ?? 0)}`;
    }
  }

  /** O que aparece no lugar da compra quando não há peças para comprar. */
  function renderNotice() {
    if (!lines || (lines.length > 0 && hasOnly('loading'))) {
      return <Notice message="Carregando a compra..." />;
    }
    if (lines.length === 0) return <EmptyCart />;
    if (hasOnly('failed')) {
      return (
        <div role="alert">
          <Notice message="Não foi possível carregar suas peças agora. Elas continuam no carrinho.">
            <RetryButton onRetry={() => handleRetry(CHECKOUT_TITLE_ID)} />
          </Notice>
        </div>
      );
    }
    if (total !== undefined && availableLines.length === 0) {
      return (
        <Notice message="Nenhuma peça do carrinho pode ser comprada agora.">
          <Link
            href="/carrinho"
            className="bg-accent text-accent-foreground inline-flex h-[52px] items-center rounded-full px-7 font-semibold"
          >
            Voltar ao carrinho
          </Link>
        </Notice>
      );
    }
  }

  function hasOnly(expected: 'loading' | 'failed') {
    return lines?.every(({ status }) => status === expected);
  }

  if (order) return <Confirmation order={order} />;

  const notice = renderNotice();

  if (!lines || notice) {
    return (
      <>
        <CheckoutHeading />
        <div className="h-2.5 bg-(--rail)" />
        {notice}
      </>
    );
  }

  return (
    <>
      <CheckoutHeading>
        {/* Remover quando a API tiver pedidos, frete e pagamento */}
        <div className="border-muted max-w-[62ch] rounded-2xl border-2 border-dashed px-[18px] py-3">
          <p className="text-muted text-sm">Só no protótipo</p>
          <p className="font-medium">
            O frete é um exemplo, e nenhum pedido ou pagamento é feito. Não use
            os dados de um cartão de verdade.
          </p>
        </div>
      </CheckoutHeading>
      <div className="px-gutter grid grid-cols-[repeat(auto-fit,minmax(min(100%,330px),1fr))] items-start gap-x-6 gap-y-9 pb-16 min-[1081px]:grid-cols-3 min-[1081px]:gap-x-[clamp(20px,2.2vw,32px)]">
        <RailSection label="Entrega">
          <Delivery
            addresses={addresses}
            selectedAddress={address}
            isFormOpen={isAddingAddress || !address}
            shipping={shipping}
            onSelectAddress={(id) => {
              setAddressId(id);
              setProblem(undefined);
            }}
            onOpenForm={() => {
              setIsAddingAddress(true);
              setProblem(undefined);
            }}
            onCloseForm={() => {
              setIsAddingAddress(false);
              setProblem(undefined);
            }}
            onAddAddress={() => {
              setAddressId(NEWEST_ADDRESS);
              setIsAddingAddress(false);
              setProblem(undefined);
            }}
            onSelectShipping={setShipping}
          />
        </RailSection>
        <RailSection label="Pagamento">
          <Payment
            method={method}
            card={card}
            cardErrors={wasCardSubmitted ? cardErrors : {}}
            installments={installments}
            total={total}
            onSelectMethod={(newMethod) => {
              setMethod(newMethod);
              setProblem(undefined);
            }}
            onChangeCard={(newCard) => {
              setCard(newCard);
              setProblem(undefined);
            }}
            onChangeInstallments={setInstallments}
          />
        </RailSection>
        <RailSection label="Resumo">
          <h2 id={SUMMARY_ID} tabIndex={-1} className="text-3xl font-semibold">
            Resumo
          </h2>
          <SummaryItems lines={lines}>
            <SummaryRow
              label={`Frete (${shipping.name})`}
              price={shipping.price}
            />
          </SummaryItems>
          <div className="flex flex-col gap-[18px] border-t-2 border-dashed border-(--rail) pt-[18px]">
            <Total
              lines={lines}
              shipping={shipping.price}
              onRetry={() => handleRetry(SUMMARY_ID)}
            >
              <button
                type="button"
                onClick={handleConfirm}
                className="bg-accent text-accent-foreground min-h-[60px] rounded-[30px] px-7 text-lg font-semibold"
              >
                {getConfirmLabel()}
              </button>
              <p
                role="status"
                className="text-danger font-medium empty:-mt-[18px]"
              >
                {problem}
              </p>
            </Total>
          </div>
          <Link
            href="/carrinho"
            className="text-accent inline-flex min-h-11 items-center justify-center font-semibold"
          >
            Voltar ao carrinho
          </Link>
        </RailSection>
      </div>
    </>
  );
}
