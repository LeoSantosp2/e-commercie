'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';

import { countCartPieces, subscribeToCart } from '@/utils/cart';

/** O servidor não conhece o carrinho, que fica no navegador. */
const getServerCount = () => undefined;

function getLabel(count: number | undefined) {
  if (count === undefined) return 'Carrinho';
  if (count === 0) return 'Carrinho vazio';
  return `Carrinho, ${count} ${count === 1 ? 'peça' : 'peças'}`;
}

export function CartLink() {
  const count = useSyncExternalStore<number | undefined>(
    subscribeToCart,
    countCartPieces,
    getServerCount,
  );

  return (
    <Link
      href="/carrinho"
      aria-label={getLabel(count)}
      className="relative grid size-11 place-items-center"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2.5 4H5l2.6 11.5h10.2L20.5 8H6" />
        <circle cx="9" cy="19.5" r="1.3" />
        <circle cx="16.5" cy="19.5" r="1.3" />
      </svg>
      {!!count && (
        <span className="bg-accent text-accent-foreground absolute top-px right-0 h-5 min-w-5 rounded-full px-[5px] text-center text-xs leading-5 font-bold">
          {count}
        </span>
      )}
    </Link>
  );
}
