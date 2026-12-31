'use client';

import { useProductActions } from './product-actions-context';

export function ListMessage() {
  const { message } = useProductActions();

  return (
    <p
      aria-live="polite"
      className={`font-medium wrap-anywhere empty:sr-only ${message?.isError ? 'text-danger' : ''}`}
    >
      {message?.text}
    </p>
  );
}
