import type { ProductImage } from './image';

export type Size = 'P' | 'M' | 'G' | 'GG';

export interface Stock {
  size: Size;
  quantity: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  /** Inteiro em centavos. */
  price: number;
  categoryId: string;
  stocks: Stock[];
  createdAt: string;
  updatedAt: string;
}

export type NewProduct = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

export interface ProductWithImage {
  product: Product;
  /** Imagem principal, se houver. */
  image?: ProductImage;
}

export interface ProductList {
  data: Product[];
  total: number;
}
