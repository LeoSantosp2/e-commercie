export const SIZES = ['P', 'M', 'G', 'GG'] as const;

export type Size = (typeof SIZES)[number];

// Maior valor aceito por uma coluna INTEGER do PostgreSQL
export const MAX_INTEGER = 2147483647;

// Separa as letras de seus acentos (NFD) e remove os acentos. A migration que
// criou a coluna search_name usa a mesma regra: ao mudá-la, recalcule a coluna
export const removeAccents = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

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
  // Média das notas com uma casa decimal; null quando não há avaliações
  averageRating: number | null;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductFilters {
  categoryId: string;
  size?: Size | undefined;
  // Limites inclusivos, em centavos
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  // Parte do nome, sem diferenciar maiúsculas de minúsculas nem acentos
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
  // Retorna o id do produto criado
  create: (newProduct: ProductData) => Promise<string>;
  update: (id: string, product: ProductData) => Promise<void>;
  delete: (id: string) => Promise<void>;
}
