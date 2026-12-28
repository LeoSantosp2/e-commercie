import { HangingProduct } from '@/components/hanging-product';
import { addMainImages, listProducts } from '@/services/products';
import type { Product } from '@/types/product';
import { loadOrNull } from '@/utils/load-or-null';

const RELATED_SIZE = 4;

async function getRelatedProducts({ id, categoryId }: Product) {
  // Um a mais, porque o próprio produto pode estar entre os mais recentes
  const { data } = await listProducts({
    skip: 0,
    limit: RELATED_SIZE + 1,
    categoryId,
  });

  return addMainImages(
    data.filter((product) => product.id !== id).slice(0, RELATED_SIZE),
  );
}

/** Peças mais recentes da mesma categoria. Sem nenhuma, a seção não aparece. */
export async function RelatedProducts({ product }: { product: Product }) {
  const items = await loadOrNull(
    getRelatedProducts(product),
    'Falha ao carregar os produtos relacionados',
  );

  if (!items?.length) return null;

  return (
    <section aria-labelledby="related-products">
      <h2
        id="related-products"
        className="px-gutter pb-6 text-3xl font-semibold"
      >
        Veja também
      </h2>
      <div className="h-2.5 bg-(--rail)" />
      <ul className="px-gutter grid grid-cols-[repeat(auto-fill,minmax(max(150px,22%),1fr))] pb-6">
        {items.map((item) => (
          <li key={item.product.id}>
            <HangingProduct {...item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
