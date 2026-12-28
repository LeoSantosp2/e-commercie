import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { Header } from '@/components/header';
import { Notice } from '@/components/notice';
import { RetryButton } from '@/components/retry-button';
import { loadOrNull } from '@/utils/load-or-null';
import { getWallColors } from '@/utils/wall-colors';

import { CategoryLayout } from './category-layout';
import { CategoryTabs } from './category-tabs';
import { FilterTag } from './filter-tag';
import {
  buildHref,
  parseFilters,
  SORT_OPTIONS,
  type SearchParams,
} from './filters';
import { getProducts } from './get-products';
import { loadCategories } from './load-categories';
import { ProductCount, Products } from './products';
import { SearchForm } from './search-form';
import { SortSelect } from './sort-select';

interface CategoryContainerProps {
  id: string;
  searchParams: SearchParams;
}

export async function CategoryContainer({
  id,
  searchParams,
}: CategoryContainerProps) {
  // Fora do Suspense: depois que o envio começa, o status não pode virar 404
  const categories = await loadCategories();

  if (!categories) {
    return (
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main className="px-gutter">
          <Notice message="Não foi possível carregar a categoria agora. Tente novamente em instantes.">
            <RetryButton />
          </Notice>
        </main>
      </div>
    );
  }

  const index = categories.findIndex((category) => category.id === id);

  if (index === -1) notFound();

  const filters = parseFilters(searchParams);
  const suspenseKey = buildHref(id, filters, { page: filters.page });
  const result = loadOrNull(
    getProducts(id, filters),
    'Falha ao carregar os produtos da categoria',
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <Header>
        <SearchForm categoryId={id} filters={filters} />
      </Header>
      <main className={`flex-1 overflow-hidden ${getWallColors(index)}`}>
        <CategoryLayout
          heading={
            <div className="flex max-w-full min-w-0 flex-col gap-2">
              <CategoryTabs categories={categories} currentId={id} />
              <h1 className="text-title-xl font-semibold">
                {categories[index].name}
              </h1>
            </div>
          }
          tools={
            <>
              <span aria-live="polite" className="text-lg font-medium">
                <Suspense key={suspenseKey}>
                  <ProductCount result={result} />
                </Suspense>
              </span>
              <SortSelect
                value={filters.sort}
                options={SORT_OPTIONS.map((option) => ({
                  ...option,
                  href: buildHref(id, filters, { sort: option.value }),
                }))}
              />
            </>
          }
          filters={<FilterTag categoryId={id} filters={filters} />}
        >
          <Suspense
            key={suspenseKey}
            fallback={
              <p role="status" className="px-7 pt-14 pb-[72px] text-xl">
                Carregando as roupas...
              </p>
            }
          >
            <Products result={result} categoryId={id} filters={filters} />
          </Suspense>
        </CategoryLayout>
      </main>
    </div>
  );
}
