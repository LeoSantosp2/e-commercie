import { randomUUID } from 'node:crypto';

import { Suspense } from 'react';

import { loadOrNull } from '@/utils/load-or-null';
import { getProductsPage } from '@/utils/products-page';
import type { SearchParams } from '@/utils/search-params';

import { PAGE_SIZE, parseListParams } from './list-params';
import { ProductListSection } from './product-list-section';
import { ProductSummary, ProductTable } from './product-table';
import { SearchForm } from './search-form';

/** Os produtos cadastrados, do mais recente para o mais antigo. */
export function ProductListContainer({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = parseListParams(searchParams);
  const result = loadOrNull(
    getProductsPage(
      { name: params.query || undefined },
      params.page,
      PAGE_SIZE,
    ),
    'Falha ao carregar a lista de produtos',
  );
  // Nova a cada requisição, mesmo sem mudar a URL: após um cadastro, o
  // formulário não pode ficar ocupado até a lista carregar
  const suspenseKey = randomUUID();

  return (
    <ProductListSection search={<SearchForm query={params.query} />}>
      <p aria-live="polite" className="sr-only">
        <Suspense key={suspenseKey}>
          <ProductSummary result={result} />
        </Suspense>
      </p>
      <Suspense
        key={suspenseKey}
        fallback={
          // A altura de uma página cheia, para a rolagem não pular
          <p role="status" className="min-h-[660px] py-8 text-xl">
            Carregando os produtos...
          </p>
        }
      >
        <ProductTable result={result} query={params.query} />
      </Suspense>
    </ProductListSection>
  );
}
