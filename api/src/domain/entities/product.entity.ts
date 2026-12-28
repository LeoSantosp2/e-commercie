export const SIZES = ['P', 'M', 'G', 'GG'] as const;

export type Size = (typeof SIZES)[number];

// Maior valor aceito por uma coluna INTEGER do PostgreSQL
export const MAX_INTEGER = 2147483647;

export interface Stock {
  size: Size;
  quantity: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  stocks: Stock[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductFilters {
  categoryId: string;
  size?: Size | undefined;
  // Limites inclusivos, em centavos
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  // Parte do nome, sem diferenciar maiúsculas de minúsculas
  name?: string | undefined;
}

export interface ProductData {
  name: string;
  description: string;
  price: number;
  categoryId: string;
  stocks: Stock[];
}

export interface ProductRepository {
  listAll: (
    skip: number,
    limit: number,
    filters: ProductFilters,
  ) => Promise<[Product[], number]>;
  listOne: (id: string) => Promise<Product | null>;
  create: (newProduct: ProductData) => Promise<void>;
  update: (id: string, product: ProductData) => Promise<void>;
  delete: (id: string) => Promise<void>;
}
