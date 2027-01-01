/** Da melhor para a pior, na ordem do gráfico. */
const RATINGS = [5, 4, 3, 2, 1];

/** Média com uma casa decimal, como a API calcula. Sem avaliações, é zero. */
export function summarizeRatings(reviews: { rating: number }[]) {
  const count = reviews.length;
  const sum = reviews.reduce((total, { rating }) => total + rating, 0);

  return {
    count,
    average: count > 0 ? Math.round((sum * 10) / count) / 10 : 0,
    bars: RATINGS.map((rating) => ({
      rating,
      count: reviews.filter((review) => review.rating === rating).length,
    })),
  };
}

/** Ex: 4,3. */
export function formatAverage(average: number) {
  return average.toFixed(1).replace('.', ',');
}

export function formatReviewCount(count: number) {
  return count === 1 ? '1 avaliação' : `${count} avaliações`;
}

export function formatStars(rating: number) {
  return rating === 1 ? '1 estrela' : `${rating} estrelas`;
}
