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

export interface ProductList {
  data: Product[];
  total: number;
}
