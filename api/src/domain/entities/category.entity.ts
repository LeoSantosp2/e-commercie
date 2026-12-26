export interface Category {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryData {
  name: string;
}

export interface CategoryRepository {
  listAll: () => Promise<Category[]>;
  listOne: (id: string) => Promise<Category | null>;
  create: (newCategory: CategoryData) => Promise<void>;
  update: (id: string, category: CategoryData) => Promise<void>;
  delete: (id: string) => Promise<void>;
  hasProducts: (id: string) => Promise<boolean>;
}
