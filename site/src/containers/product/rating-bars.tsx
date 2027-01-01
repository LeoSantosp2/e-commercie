import { formatReviewCount, formatStars } from './rating';
import { STAR_PATH } from './stars';

interface RatingBarsProps {
  bars: { rating: number; count: number }[];
  total: number;
  selected?: number;
  /** `undefined` quando a nota escolhida é desmarcada. */
  onSelect: (rating?: number) => void;
}

/** Quantas avaliações há de cada nota. Cada barra também filtra a lista. */
export function RatingBars({
  bars,
  total,
  selected,
  onSelect,
}: RatingBarsProps) {
  return (
    <div role="group" aria-label="Filtrar por nota" className="flex flex-col">
      {bars.map(({ rating, count }) => (
        <button
          key={rating}
          type="button"
          aria-label={`${formatStars(rating)}, ${formatReviewCount(count)}`}
          aria-pressed={rating === selected}
          disabled={count === 0}
          onClick={() => onSelect(rating === selected ? undefined : rating)}
          className="group disabled:text-muted grid h-11 grid-cols-[12px_16px_minmax(0,1fr)_3ch] items-center gap-2.5 font-medium disabled:cursor-default aria-pressed:font-bold"
        >
          {rating}
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="fill-star"
          >
            <path d={STAR_PATH} />
          </svg>
          <span className="bg-foreground/12 outline-foreground h-2.5 outline-offset-2 group-enabled:group-hover:outline-2">
            <span
              className="bg-foreground group-aria-pressed:bg-accent block h-full"
              style={{ width: `${(count / total) * 100}%` }}
            />
          </span>
          <span className="text-right">{count}</span>
        </button>
      ))}
    </div>
  );
}
