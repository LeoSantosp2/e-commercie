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
  create: (newCategory: CategoryData) => Promise<void>;
}
