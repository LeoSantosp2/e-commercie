import 'server-only';

import type { NewReview, Review, ReviewList } from '@/types/review';

import { api } from './api';

const BATCH_SIZE = 100;

function listReviews(productId: string, skip: number) {
  return api<ReviewList>(`/products/${encodeURIComponent(productId)}/reviews`, {
    query: { skip, limit: BATCH_SIZE },
  });
}

/**
 * Busca todas as avaliações do produto, em lotes, da mais recente para a mais
 * antiga. A API não conta nem filtra por nota, e não informa qual é a do
 * usuário: o custo cresce com a quantidade de avaliações.
 */
export async function listAllReviews(productId: string): Promise<Review[]> {
  const first = await listReviews(productId, 0);
  const batchCount = Math.ceil(first.total / BATCH_SIZE);

  const others = await Promise.all(
    Array.from({ length: Math.max(batchCount - 1, 0) }, (_, index) =>
      listReviews(productId, (index + 1) * BATCH_SIZE),
    ),
  );
  const reviews = [first, ...others].flatMap(({ data }) => data);

  // Uma avaliação criada durante a busca empurra outra para o lote seguinte
  return [...new Map(reviews.map((review) => [review.id, review])).values()];
}

/** Só para clientes. Falha com 409 se ele já tiver avaliado o produto. */
export async function createReview(
  productId: string,
  review: NewReview,
  accessToken: string,
) {
  await api(`/products/${encodeURIComponent(productId)}/reviews`, {
    method: 'POST',
    body: review,
    accessToken,
  });
}

/** Só para o autor. */
export function updateReview(
  id: string,
  review: NewReview,
  accessToken: string,
) {
  return api<void>(`/reviews/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: review,
    accessToken,
  });
}

/** A API aceita o autor e qualquer funcionário. */
export function deleteReview(id: string, accessToken: string) {
  return api<void>(`/reviews/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    accessToken,
  });
}
