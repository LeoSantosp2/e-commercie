export interface Review {
  id: string;
  /** Inteiro de 1 a 5. */
  rating: number;
  comment: string | null;
  productId: string;
  customerId: string;
  customerName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewList {
  data: Review[];
  total: number;
}

export interface NewReview {
  rating: number;
  comment: string;
}
