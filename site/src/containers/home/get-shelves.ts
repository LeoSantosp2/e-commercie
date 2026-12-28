import 'server-only';

import { ApiError } from '@/services/api';
import { listCategories } from '@/services/categories';
import { listProductImages, listProducts } from '@/services/products';
import type { Category } from '@/types/category';
import type { ProductImage } from '@/types/image';
import type { Product } from '@/types/product';
import { normalizeText } from '@/utils/normalize-text';

/** Máximo de peças exibidas em cada prateleira. */
const SHELF_SIZE = 12;

/** A API não tem busca: o filtro é feito nas peças mais recentes da categoria. */
const SEARCH_SIZE = 100;

export interface ShelfData {
  category: Category;
  items: { product: Product; image?: ProductImage }[];
  /** Indica que a categoria tem mais peças do que as buscadas. */
  isPartial: boolean;
}

async function getMainImage(productId: string) {
  try {
    const images = await listProductImages(productId);

    return images.find((image) => image.isPrimary) ?? images[0];
  } catch (error) {
    // Uma imagem indisponível não deve derrubar a prateleira
    if (error instanceof ApiError) return undefined;

    throw error;
  }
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

  const items = await Promise.all(
    products.map(async (product) => ({
      product,
      image: await getMainImage(product.id),
    })),
  );

  return { category, items, isPartial: total > data.length };
}

/** Monta uma prateleira por categoria, da mais antiga para a mais nova. */
export async function getShelves(query: string) {
  const search = normalizeText(query);
  const categories = await listCategories();

  return Promise.all(
    categories
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((category) => getShelf(category, search)),
  );
}
