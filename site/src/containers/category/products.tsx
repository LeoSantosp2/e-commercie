import { HangingProduct } from '@/components/hanging-product';
import { Notice } from '@/components/notice';
import { RetryButton } from '@/components/retry-button';
import type { ProductsPage } from '@/utils/products-page';

import { hasFilters, type Filters } from './filters';
import { Pagination } from './pagination';

/** `null` indica falha na API. */
type ProductsResult = Promise<ProductsPage | null>;

export async function ProductCount({ result }: { result: ProductsResult }) {
  const products = await result;

  if (!products) return null;

  return products.total === 1 ? '1 peça' : `${products.total} peças`;
}

interface ProductsProps {
  result: ProductsResult;
  categoryId: string;
  filters: Filters;
}

export async function Products({ result, categoryId, filters }: ProductsProps) {
  const products = await result;

  if (!products) {
    return (
      <Notice message="Não foi possível carregar as roupas agora. Tente novamente em instantes.">
        <RetryButton />
      </Notice>
    );
  }

  const { items, page, pageCount } = products;

  if (items.length === 0) {
    return (
      <p className="px-7 pt-14 pb-[72px] text-xl">
        {hasFilters(filters)
          ? 'Nenhuma peça com esses filtros. Tire algum filtro para ver mais opções.'
          : 'Ainda não há roupas nesta categoria.'}
      </p>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(max(150px,28%),1fr))]">
        {items.map(({ product, image }) => (
          <li key={product.id}>
            <HangingProduct product={product} image={image} />
          </li>
        ))}
      </ul>
      <Pagination
        categoryId={categoryId}
        filters={filters}
        page={page}
        pageCount={pageCount}
      />
    </>
  );
}
