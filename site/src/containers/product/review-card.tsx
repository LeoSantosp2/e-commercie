import type { ReviewItem } from './review-items';
import { Stars } from './stars';

interface ReviewCardProps {
  review: ReviewItem;
  editButtonId: string;
  isLocked: boolean;
  /** Sem isto, a avaliação do usuário fica sem os botões. */
  onEdit?: () => void;
  onDelete: () => void;
}

const BUTTON_CLASSES =
  'h-11 font-medium underline underline-offset-4 aria-disabled:cursor-not-allowed aria-disabled:opacity-70';

/** Os botões, só na avaliação do usuário, mantêm o foco quando bloqueados. */
export function ReviewCard({
  review: { rating, comment, author, date, isOwn },
  editButtonId,
  isLocked,
  onEdit,
  onDelete,
}: ReviewCardProps) {
  return (
    <li className="flex flex-[0_0_clamp(260px,27vw,380px)] snap-start flex-col items-start gap-3.5 rounded-[20px] bg-(--wall) p-6">
      <Stars value={rating} label={`${rating} de 5 estrelas`} size={22} />
      {comment ? (
        <p className="w-full flex-1 text-lg wrap-anywhere whitespace-pre-line">
          {comment}
        </p>
      ) : (
        <p className="text-muted flex-1 text-lg">Avaliou sem comentar.</p>
      )}
      <div className="flex w-full flex-col">
        <span className="font-semibold wrap-anywhere">{author}</span>
        <span className="text-muted text-sm">{date}</span>
      </div>
      {isOwn && onEdit && (
        <div className="flex gap-[22px]">
          <button
            type="button"
            id={editButtonId}
            aria-label="Editar sua avaliação"
            aria-disabled={isLocked}
            onClick={onEdit}
            className={BUTTON_CLASSES}
          >
            Editar
          </button>
          <button
            type="button"
            aria-label="Excluir sua avaliação"
            aria-disabled={isLocked}
            onClick={onDelete}
            className={BUTTON_CLASSES}
          >
            {isLocked ? 'Excluindo...' : 'Excluir'}
          </button>
        </div>
      )}
    </li>
  );
}
