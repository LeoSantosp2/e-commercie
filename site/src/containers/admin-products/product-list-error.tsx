'use client';

import { Notice } from '@/components/notice';

import { LIST_ERROR, ProductListSection } from './product-list-section';
import { RetryListButton } from './retry-list-button';

/** Só no lugar da lista: o formulário acima continua como estava. */
export function ProductListErrorContainer({ reset }: { reset: () => void }) {
  return (
    <ProductListSection>
      <Notice message={LIST_ERROR}>
        <RetryListButton reset={reset} />
      </Notice>
    </ProductListSection>
  );
}
