import { formatAverage, formatReviewCount, summarizeRatings } from './rating';
import { Stars } from './stars';

/** Resumo na etiqueta do produto, que leva às avaliações. */
export function RatingLink({ reviews }: { reviews?: { rating: number }[] }) {
  const { average, count } = summarizeRatings(reviews ?? []);
  const averageText = formatAverage(average);

  function getText() {
    // Falharam ao carregar: a seção explica
    if (!reviews) return 'Ver avaliações';
    if (count === 0) return 'Ainda sem avaliações';

    return `${averageText} (${formatReviewCount(count)})`;
  }

  return (
    <a
      href="#avaliacoes"
      className="-my-1.5 inline-flex min-h-11 items-center gap-2.5 self-start font-medium"
    >
      {count > 0 && (
        <Stars value={average} label={`Média ${averageText} de 5`} size={20} />
      )}
      {getText()}
    </a>
  );
}
