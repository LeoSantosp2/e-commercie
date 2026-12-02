export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductFilters {
  categoryId: string;
}

export interface ProductData {
  name: string;
  description: string;
  price: number;
  categoryId: string;
}

export interface ProductRepository {
  listAll: (
    skip: number,
    limit: number,
    filters: ProductFilters,
  ) => Promise<[Product[], number]>;
  create: (newProduct: ProductData) => Promise<void>;
}
