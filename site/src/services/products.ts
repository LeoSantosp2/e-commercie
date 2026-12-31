import 'server-only';

import type { ProductImage } from '@/types/image';
import type {
  NewProduct,
  Product,
  ProductList,
  ProductWithImage,
  Size,
} from '@/types/product';
import { normalizeText } from '@/utils/normalize-text';

import { api, ApiError } from './api';

const BATCH_SIZE = 100;

export interface ProductFilters {
  categoryId?: string;
  /** Parte do nome, sem diferenciar maiúsculas nem acentos. */
  name?: string;
  /** Só produtos com estoque disponível no tamanho. */
  size?: Size;
  /** Em centavos, inclusivo. */
  minPrice?: number;
  /** Em centavos, inclusivo. */
  maxPrice?: number;
}

interface ListProductsParams extends ProductFilters {
  skip: number;
  limit: number;
}

/** Textos que a API recusa: só com acentos, sem letras, ou com caractere nulo. */
function isSearchable(name: string) {
  return normalizeText(name) !== '' && !name.includes('\0');
}

/** Do mais recente para o mais antigo. */
export async function listProducts(
  params: ListProductsParams,
): Promise<ProductList> {
  // Nenhum nome tem esse texto. Com ele, a API responderia 400
  if (params.name !== undefined && !isSearchable(params.name)) {
    return { data: [], total: 0 };
  }
  return api<ProductList>('/products', { query: { ...params } });
}

/** Quantos produtos a categoria tem. A API só informa junto com a lista. */
export async function countProducts(categoryId: string) {
  const { total } = await listProducts({ categoryId, skip: 0, limit: 1 });

  return total;
}

/**
 * Busca todos os produtos que atendem aos filtros, em lotes. Serve para o que a
 * API não faz, como ordenar: o custo cresce com a quantidade de produtos.
 */
export async function listAllProducts(
  filters: ProductFilters,
): Promise<Product[]> {
  const first = await listProducts({ ...filters, skip: 0, limit: BATCH_SIZE });
  const batchCount = Math.ceil(first.total / BATCH_SIZE);

  const others = await Promise.all(
    Array.from({ length: Math.max(batchCount - 1, 0) }, (_, index) =>
      listProducts({
        ...filters,
        skip: (index + 1) * BATCH_SIZE,
        limit: BATCH_SIZE,
      }),
    ),
  );

  return [first, ...others].flatMap(({ data }) => data);
}

export function getProduct(id: string) {
  return api<Product>(`/products/${encodeURIComponent(id)}`);
}

/**
 * Só para funcionários. Falha com 404 se a categoria não existir. Resolve para o
 * id do produto criado.
 */
export async function createProduct(product: NewProduct, accessToken?: string) {
  const { id } = await api<{ id: string }>('/products', {
    method: 'POST',
    body: product,
    accessToken,
  });

  return id;
}

/** Só para funcionários. Falha com 404 se o produto ou a categoria não existir. */
export function updateProduct(
  id: string,
  product: NewProduct,
  accessToken?: string,
) {
  return api<void>(`/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: product,
    accessToken,
  });
}

/** Só para funcionários. A API remove também as imagens. */
export function deleteProduct(id: string, accessToken?: string) {
  return api<void>(`/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    accessToken,
  });
}

/**
 * Só para funcionários. A imagem entra no fim da lista, e a primeira do produto
 * vira a principal.
 */
export async function uploadProductImage(
  productId: string,
  file: File,
  accessToken?: string,
) {
  const body = new FormData();
  body.append('images', file);

  await api(`/products/${encodeURIComponent(productId)}/images`, {
    method: 'POST',
    body,
    accessToken,
  });
}

/** Só para funcionários. Se for a principal, a próxima toma o lugar dela. */
export function deleteImage(id: string, accessToken?: string) {
  return api<void>(`/images/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    accessToken,
  });
}

/** Ordenadas por posição. */
export function listProductImages(productId: string) {
  return api<ProductImage[]>(
    `/products/${encodeURIComponent(productId)}/images`,
  );
}

/** `undefined` se não houver imagem ou se a busca falhar. */
export async function getMainImage(productId: string) {
  try {
    const images = await listProductImages(productId);

    return images.find((image) => image.isPrimary) ?? images[0];
  } catch (error) {
    // Uma imagem indisponível não deve derrubar a lista de produtos
    if (error instanceof ApiError) return undefined;

    throw error;
  }
}

/** Busca a imagem principal de cada produto, com uma chamada por produto. */
export function addMainImages(
  products: Product[],
): Promise<ProductWithImage[]> {
  return Promise.all(
    products.map(async (product) => ({
      product,
      image: await getMainImage(product.id),
    })),
  );
}
