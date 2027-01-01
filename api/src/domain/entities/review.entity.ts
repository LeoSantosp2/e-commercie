export const MIN_RATING = 1;
export const MAX_RATING = 5;

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  productId: string;
  customerId: string;
  customerName: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewData {
  rating: number;
  comment?: string;
}

export interface ReviewRepository {
  listByProduct: (
    productId: string,
    skip: number,
    limit: number,
  ) => Promise<[Review[], number]>;
  listOne: (id: string) => Promise<Review | null>;
  // Retorna false quando o cliente já avaliou o produto
  create: (
    productId: string,
    customerId: string,
    newReview: ReviewData,
  ) => Promise<boolean>;
  update: (id: string, review: ReviewData) => Promise<void>;
  delete: (id: string) => Promise<void>;
}
