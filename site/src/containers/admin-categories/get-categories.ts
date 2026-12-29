import 'server-only';

import { listCategories } from '@/services/categories';
import { countProducts } from '@/services/products';
import type { Category } from '@/types/category';
import { loadOrNull } from '@/utils/load-or-null';

export interface CategoryWithCount extends Category {
  /** `null` se a contagem falhar. */
  productCount: number | null;
}

/** Com uma chamada por categoria, já que a API não informa a contagem. */
export async function getCategories(): Promise<CategoryWithCount[]> {
  const categories = await listCategories();

  return Promise.all(
    categories.map(async (category) => ({
      ...category,
      productCount: await loadOrNull(
        countProducts(category.id),
        'Falha ao contar os produtos da categoria',
      ),
    })),
  );
}
