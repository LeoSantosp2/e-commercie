export interface ProductImage {
  id: string;
  /** Nome do arquivo, servido em `/uploads/{storageKey}`. */
  storageKey: string;
  position: number;
  isPrimary: boolean;
  productId: string;
  createdAt: string;
  updatedAt: string;
}
