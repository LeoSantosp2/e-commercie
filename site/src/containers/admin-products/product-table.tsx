import { Notice } from '@/components/notice';
import { ProductPhoto } from '@/components/product-photo';
import type { ProductWithImage, Stock } from '@/types/product';
import { formatPrice } from '@/utils/format-price';
import { loadCategories } from '@/utils/load-categories';
import type { ProductsPage } from '@/utils/products-page';
import { SIZES } from '@/utils/sizes';

import { PAGE_SIZE } from './list-params';
import { Pagination } from './pagination';
import { LIST_ERROR } from './product-list-section';
import { ProductRowActions } from './product-row-actions';
import { RetryListButton } from './retry-list-button';

/** Até esta quantidade, o estoque aparece em destaque. */
const LOW_STOCK = 5;

const CELL_CLASSES = 'px-2.5 py-[9px] first:pl-4 last:pr-4';

/** `null` indica falha na API. */
type ProductsResult = Promise<ProductsPage | null>;

/** Anuncia o resultado a quem usa leitor de tela. */
export async function ProductSummary({ result }: { result: ProductsResult }) {
  const products = await result;

  if (!products) return LIST_ERROR;

  const { total, page, pageCount } = products;
  if (total === 0) return 'Nenhum produto encontrado';

  const count =
    total === 1 ? '1 produto encontrado' : `${total} produtos encontrados`;

  return pageCount > 1 ? `${count}, página ${page} de ${pageCount}` : count;
}

interface ProductTableProps {
  result: ProductsResult;
  query: string;
}

export async function ProductTable({ result, query }: ProductTableProps) {
  const [products, categories] = await Promise.all([result, loadCategories()]);

  if (!products) {
    return (
      <Notice message={LIST_ERROR}>
        <RetryListButton />
      </Notice>
    );
  }

  const { items, total, page, pageCount } = products;
  const start = (page - 1) * PAGE_SIZE;

  if (total === 0) {
    return (
      <p className="bg-field rounded-[20px] px-4 py-8">
        {query
          ? 'Nenhum produto com esse nome. Tente outra palavra.'
          : 'Ainda não há produtos cadastrados.'}
      </p>
    );
  }

  const getCategoryName = (id: string) =>
    categories?.find((category) => category.id === id)?.name ?? 'Indisponível';

  return (
    <div className="bg-field overflow-hidden rounded-[20px]">
      <div
        // Em telas estreitas a tabela rola, também pelo teclado
        role="region"
        aria-label="Tabela de produtos"
        tabIndex={0}
        className="overflow-x-auto focus-visible:-outline-offset-3"
      >
        <table className="w-full min-w-[840px] table-fixed text-left leading-[1.35] tabular-nums">
          <thead className="text-muted text-sm">
            <tr className="*:border-line *:border-b *:px-2.5 *:py-3.5 *:font-semibold *:first:pl-4 *:last:pr-4">
              <th scope="col" className="w-[35%]">
                Produto
              </th>
              <th scope="col" className="w-[21%]">
                Categoria
              </th>
              <th scope="col" className="w-[13%] text-right">
                Preço
              </th>
              <th scope="col" className="w-[17%] text-right">
                Estoque
              </th>
              <th scope="col" className="w-[14%] text-right">
                Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map(({ product, image }) => (
              <ProductRow
                key={product.id}
                product={product}
                image={image}
                categoryName={getCategoryName(product.categoryId)}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5">
        <span className="text-muted">
          {`${start + 1} a ${start + items.length} de ${total === 1 ? '1 produto' : `${total} produtos`}`}
        </span>
        <Pagination query={query} page={page} pageCount={pageCount} />
      </div>
    </div>
  );
}

interface ProductRowProps extends ProductWithImage {
  categoryName: string;
}

function ProductRow({ product, image, categoryName }: ProductRowProps) {
  const total = product.stocks.reduce((sum, stock) => sum + stock.quantity, 0);

  return (
    <tr className="*:border-line *:border-b">
      <th scope="row" className={`${CELL_CLASSES} font-medium`}>
        <div className="flex items-center gap-3">
          <div className="bg-wall-green grid size-12 flex-none place-items-center overflow-hidden rounded-[10px]">
            <ProductPhoto image={image} className="w-full" sizes="48px" />
          </div>
          <span className="min-w-0 wrap-anywhere">{product.name}</span>
        </div>
      </th>
      <td className={`${CELL_CLASSES} wrap-anywhere`}>{categoryName}</td>
      <td className={`${CELL_CLASSES} text-right`}>
        {formatPrice(product.price)}
      </td>
      <td className={`${CELL_CLASSES} text-right`}>
        <span
          className={`font-semibold ${total <= LOW_STOCK ? 'text-danger' : ''}`}
        >
          {total === 0 ? 'Esgotado' : total}
        </span>
        <span className="text-caption text-muted block">
          {formatStocks(product.stocks)}
        </span>
      </td>
      <td className={CELL_CLASSES}>
        <ProductRowActions id={product.id} name={product.name} />
      </td>
    </tr>
  );
}

/** Um tamanho que a API não informa não tem estoque. */
function formatStocks(stocks: Stock[]) {
  return SIZES.map((size) => {
    const stock = stocks.find((item) => item.size === size);

    return `${size} ${stock?.quantity ?? 0}`;
  }).join(', ');
}
