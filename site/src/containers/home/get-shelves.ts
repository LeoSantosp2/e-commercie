import 'server-only';

import { listCategories } from '@/services/categories';
import { addMainImages, listProducts } from '@/services/products';
import type { Category } from '@/types/category';
import type { ProductWithImage } from '@/types/product';
import { normalizeText } from '@/utils/normalize-text';

/** Máximo de peças exibidas em cada prateleira. */
const SHELF_SIZE = 12;

/** A API não tem busca: o filtro é feito nas peças mais recentes da categoria. */
const SEARCH_SIZE = 100;

export interface ShelfData {
  category: Category;
  items: ProductWithImage[];
  /** Indica que a categoria tem mais peças do que as buscadas. */
  isPartial: boolean;
}

async function getShelf(
  category: Category,
  search: string,
): Promise<ShelfData> {
  const { data, total } = await listProducts({
    skip: 0,
    limit: search ? SEARCH_SIZE : SHELF_SIZE,
    categoryId: category.id,
  });

  const products = data
    .filter(({ name }) =>
      normalizeText(`${name} ${category.name}`).includes(search),
    )
    .slice(0, SHELF_SIZE);

  return {
    category,
    items: await addMainImages(products),
    isPartial: total > data.length,
  };
}

/** Monta uma prateleira por categoria. */
export async function getShelves(query: string) {
  const search = normalizeText(query);
  const categories = await listCategories();

  return Promise.all(categories.map((category) => getShelf(category, search)));
}
