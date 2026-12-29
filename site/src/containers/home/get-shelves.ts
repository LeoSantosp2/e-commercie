import 'server-only';

import { listCategories } from '@/services/categories';
import { addMainImages, listProducts } from '@/services/products';
import type { Category } from '@/types/category';
import type { ProductWithImage } from '@/types/product';
import { normalizeText } from '@/utils/normalize-text';

/** Máximo de peças exibidas em cada prateleira. */
const SHELF_SIZE = 12;

export interface ShelfData {
  category: Category;
  items: ProductWithImage[];
}

async function getShelf(category: Category, query: string): Promise<ShelfData> {
  // A busca pelo nome da categoria mostra a prateleira toda. Uma busca só com
  // acentos fica vazia, e o texto vazio está contido em qualquer nome
  const search = normalizeText(query);
  const matchesCategory =
    !query || (search !== '' && normalizeText(category.name).includes(search));

  const { data } = await listProducts({
    skip: 0,
    limit: SHELF_SIZE,
    categoryId: category.id,
    name: matchesCategory ? undefined : query,
  });

  return { category, items: await addMainImages(data) };
}

/** Monta uma prateleira por categoria. `query` deve vir sem espaços nas pontas. */
export async function getShelves(query: string) {
  const categories = await listCategories();

  return Promise.all(categories.map((category) => getShelf(category, query)));
}
