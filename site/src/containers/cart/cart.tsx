'use client';

import { useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { toast } from 'react-toastify';

import { Notice } from '@/components/notice';
import { RetryButton } from '@/components/retry-button';
import {
  readCart,
  removeFromCart,
  restoreToCart,
  setCartQuantity,
  subscribeToCart,
  type CartItem,
} from '@/utils/cart';

import { CartItemRow } from './cart-item-row';
import {
  formatPieces,
  getLineId,
  getLineLabel,
  toCartLine,
  type CartLine,
} from './cart-line';
import { EmptyCart } from './empty-cart';
import { Summary } from './summary';
import { useCartProducts } from './use-cart-products';

interface Message {
  text: string;
  isError?: boolean;
  /** Item removido, que pode voltar para a posição que ocupava. */
  removed?: { item: CartItem; index: number; label: string };
}

const SAVE_ERROR: Message = {
  text: 'Não foi possível salvar a mudança neste navegador. O carrinho continua como estava.',
  isError: true,
};

const TITLE_ID = 'cart-title';

/** O servidor não conhece o carrinho, que fica no navegador. */
const getServerItems = () => undefined;

function focusElement(id: string) {
  document.getElementById(id)?.focus();
}

export function Cart() {
  const items = useSyncExternalStore<CartItem[] | undefined>(
    subscribeToCart,
    readCart,
    getServerItems,
  );
  const { results, retry } = useCartProducts(items);
  const [message, setMessage] = useState<Message>();

  const lines = items?.map((item) => toCartLine(item, results[item.productId]));

  function handleChangeQuantity(line: CartLine, quantity: number) {
    const isSaved = setCartQuantity(line, quantity);
    setMessage(isSaved ? undefined : SAVE_ERROR);
    return isSaved;
  }

  function handleRemove(line: CartLine, index: number) {
    const neighbor = lines?.[index + 1] ?? lines?.[index - 1];
    if (!removeFromCart(line)) return setMessage(SAVE_ERROR);

    const label = getLineLabel(line);
    setMessage({
      text: `${label}, saiu do carrinho.`,
      removed: { item: line, index, label },
    });
    // O botão usado some com a linha: o foco vai para a vizinha
    focusElement(neighbor ? getLineId(neighbor) : TITLE_ID);
  }

  function handleUndo({ item, index, label }: NonNullable<Message['removed']>) {
    // A linha precisa estar na tela para receber o foco
    const isSaved = flushSync(() => {
      const result = restoreToCart(item, index);
      setMessage(result ? undefined : SAVE_ERROR);
      return result;
    });
    if (isSaved) toast.success(`${label}, voltou para o carrinho.`);
    focusElement(isSaved ? getLineId(item) : TITLE_ID);
  }

  async function handleRetry(focusId: string) {
    await retry();
    // O botão perde o foco ao ser desativado
    if (document.activeElement === document.body) focusElement(focusId);
  }

  function renderContent() {
    if (!lines) return <Notice message="Carregando o carrinho..." />;
    if (lines.length === 0) return <EmptyCart />;
    if (lines.every(({ status }) => status === 'loading')) {
      return <Notice message="Carregando o carrinho..." />;
    }
    if (lines.every(({ status }) => status === 'failed')) {
      return (
        <div role="alert">
          <Notice message="Não foi possível carregar o carrinho agora. Suas peças continuam salvas.">
            <RetryButton onRetry={() => handleRetry(TITLE_ID)} />
          </Notice>
        </div>
      );
    }

    return (
      <div className="px-gutter flex flex-col pb-16 min-[881px]:flex-row min-[881px]:items-start min-[881px]:gap-[clamp(24px,4.5vw,72px)]">
        <section aria-label="Peças" className="min-w-0 min-[881px]:flex-1">
          <ul>
            {lines.map((line, index) => (
              <CartItemRow
                key={getLineId(line)}
                line={line}
                onChangeQuantity={(quantity) =>
                  handleChangeQuantity(line, quantity)
                }
                onAdjust={(stock) => {
                  if (handleChangeQuantity(line, stock)) {
                    focusElement(getLineId(line));
                  }
                }}
                onRemove={() => handleRemove(line, index)}
              />
            ))}
          </ul>
        </section>
        {/* Empilhada, a etiqueta ganha a própria arara */}
        <div className="-mx-gutter mt-3 h-2.5 bg-(--rail) min-[881px]:hidden" />
        <section
          aria-labelledby="cart-summary"
          className="mx-auto w-full max-w-[440px] min-[881px]:mx-0"
        >
          <Summary lines={lines} onRetry={() => handleRetry('cart-summary')} />
        </section>
      </div>
    );
  }

  return (
    <>
      <div className="px-gutter flex flex-col gap-3 pt-[clamp(24px,3vw,40px)] pb-7">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <h1
            id={TITLE_ID}
            tabIndex={-1}
            className="text-title-xl font-semibold"
          >
            Seu carrinho
          </h1>
          {items && (
            <span className="text-lg font-medium">
              {formatPieces(
                items.reduce((total, { quantity }) => total + quantity, 0),
              )}
            </span>
          )}
        </div>
        <div
          role="status"
          className={`flex flex-wrap items-center gap-x-3.5 font-medium ${message?.isError ? 'text-danger' : ''}`}
        >
          {message?.text}
          {message?.removed && (
            <button
              type="button"
              onClick={() => message.removed && handleUndo(message.removed)}
              className="h-11 underline underline-offset-4"
            >
              Desfazer
            </button>
          )}
        </div>
      </div>
      <div className="h-2.5 bg-(--rail)" />
      {renderContent()}
    </>
  );
}
