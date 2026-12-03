export interface Image {
  id: string;
  storageKey: string;
  position: number;
  isPrimary: boolean;
  productId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ImageData {
  position: number;
  isPrimary: boolean;
}

export interface ImageRepository {
  listByProduct: (productId: string) => Promise<Image[]>;
  listOne: (id: string) => Promise<Image | null>;
  createMany: (productId: string, storageKeys: string[]) => Promise<void>;
  update: (id: string, image: ImageData) => Promise<void>;
  delete: (id: string) => Promise<void>;
}

export interface ImageStorage {
  delete: (storageKeys: string[]) => Promise<void>;
}
