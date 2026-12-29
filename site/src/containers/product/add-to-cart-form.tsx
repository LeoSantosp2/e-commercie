'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { toast } from 'react-toastify';

import type { Product, Size } from '@/types/product';
import { addToCart, type AddToCartResult } from '@/utils/cart';
import { SIZES } from '@/utils/sizes';

type Feedback =
  | Exclude<AddToCartResult, { status: 'added' }>
  | { status: 'missing-size' };

const CART_LINK_CLASSES =
  'text-accent inline-flex min-h-11 items-center font-semibold underline underline-offset-4';

interface AddToCartFormProps {
  product: Pick<Product, 'id' | 'name' | 'stocks'>;
}

/** Escolha do tamanho e botão que põe a peça no carrinho do navegador. */
export function AddToCartForm({ product }: AddToCartFormProps) {
  const [size, setSize] = useState<Size>();
  const [feedback, setFeedback] = useState<Feedback>();
  const messageId = useId();

  const getStock = (option: Size) =>
    product.stocks.find((stock) => stock.size === option)?.quantity ?? 0;
  const isAvailable = (option: Size) => getStock(option) > 0;
  const isSoldOut = !SIZES.some(isAvailable);
  const isMissingSize = feedback?.status === 'missing-size';
  const isError = isMissingSize || feedback?.status === 'not-saved';

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!size) return setFeedback({ status: 'missing-size' });

    const result = addToCart(product.id, size, getStock(size));
    if (result.status !== 'added') return setFeedback(result);

    setFeedback(undefined);
    notifyAdded(result.quantity);
  }

  function notifyAdded(quantity: number) {
    const pieces = quantity > 1 ? ` (${quantity} peças)` : '';

    // O aviso novo substitui o anterior, que teria a quantidade antiga
    toast.dismiss();
    toast.success(
      <p className="flex flex-wrap items-center gap-x-3.5 wrap-anywhere">
        {`${product.name}, tamanho ${size}, está no carrinho${pieces}.`}
        <Link
          href="/carrinho"
          onClick={() => toast.dismiss()}
          className={CART_LINK_CLASSES}
        >
          Ver carrinho
        </Link>
      </p>,
    );
  }

  function getMessage() {
    switch (feedback?.status) {
      case 'missing-size':
        return 'Escolha um tamanho antes de adicionar.';
      case 'not-saved':
        return 'Não foi possível salvar o carrinho neste navegador. Nada foi adicionado.';
      case 'limit-reached':
        return `Seu carrinho já tem todas as peças disponíveis no tamanho ${size}.`;
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <fieldset aria-describedby={isMissingSize ? messageId : undefined}>
        <legend className="mb-2.5 font-semibold">Tamanho</legend>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((option) => (
            <label key={option} className="relative">
              <input
                type="radio"
                name="size"
                value={option}
                checked={size === option}
                disabled={!isAvailable(option)}
                aria-label={
                  isAvailable(option)
                    ? `Tamanho ${option}`
                    : `Tamanho ${option}, esgotado`
                }
                onChange={() => {
                  setSize(option);
                  setFeedback(undefined);
                }}
                className="peer absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
              <span className="border-muted bg-field text-input peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-accent peer-disabled:text-muted flex h-[52px] min-w-[60px] items-center justify-center rounded-full border px-3.5 font-medium peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-disabled:border-dashed peer-disabled:bg-transparent peer-disabled:line-through">
                {option}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-2.5">
        <button
          type="submit"
          disabled={isSoldOut}
          className="bg-accent text-accent-foreground disabled:border-muted disabled:text-muted h-[60px] rounded-full text-lg font-semibold disabled:cursor-not-allowed disabled:border disabled:border-dashed disabled:bg-transparent"
        >
          {isSoldOut ? 'Esgotado' : 'Adicionar ao carrinho'}
        </button>
        <p
          id={messageId}
          role="status"
          className={`flex flex-wrap items-center gap-x-3.5 font-medium ${isError ? 'text-danger' : ''}`}
        >
          {getMessage()}
          {feedback?.status === 'limit-reached' && (
            <Link href="/carrinho" className={CART_LINK_CLASSES}>
              Ver carrinho
            </Link>
          )}
        </p>
      </div>
    </form>
  );
}
