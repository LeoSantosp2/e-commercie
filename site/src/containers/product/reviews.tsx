'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { toast } from 'react-toastify';

import { DeleteDialog } from '@/components/delete-dialog';
import { sendAction } from '@/utils/send-action';

import { removeReview } from './actions';
import {
  formatAverage,
  formatReviewCount,
  formatStars,
  summarizeRatings,
} from './rating';
import { RatingBars } from './rating-bars';
import { ReviewCard } from './review-card';
import { ReviewForm } from './review-form';
import type { ReviewItem } from './review-items';
import { Stars } from './stars';

const TITLE_ID = 'reviews-title';
const COMMENTS_TITLE_ID = 'comments-title';
const EDIT_BUTTON_ID = 'edit-review';

interface ReviewsProps {
  productId: string;
  /** A do usuário, se houver, é a primeira. */
  reviews: ReviewItem[];
  /** Exibido no lugar do formulário para quem não pode avaliar. */
  notice?: React.ReactNode;
}

export function Reviews({ productId, reviews, notice }: ReviewsProps) {
  const [chosenRating, setChosenRating] = useState<number>();
  const [isEditing, setIsEditing] = useState(false);
  /** A avaliação do usuário, à espera da confirmação para ser excluída. */
  const [deletingId, setDeletingId] = useState<string>();
  const [failure, setFailure] = useState<string>();
  /** Elemento que recebe o foco se o controle usado sumir da tela. */
  const [nextFocus, setNextFocus] = useState<{ id: string }>();
  const [isDeleting, startTransition] = useTransition();
  const listRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const { average, count, bars } = summarizeRatings(reviews);
  const own = reviews.find(({ isOwn }) => isOwn);
  // A última avaliação com a nota escolhida pode ter sido excluída
  const filter = reviews.some(({ rating }) => rating === chosenRating)
    ? chosenRating
    : undefined;
  const visible = filter
    ? reviews.filter(({ rating }) => rating === filter)
    : reviews;

  useEffect(() => {
    if (nextFocus && document.activeElement === document.body) {
      const target =
        document.getElementById(nextFocus.id) ??
        document.getElementById(TITLE_ID);
      target?.focus();
    }
  }, [nextFocus]);

  function closeForm(focusId: string) {
    setIsEditing(false);
    setNextFocus({ id: focusId });
  }

  function confirmDelete(id: string) {
    if (isDeleting) return;

    setFailure(undefined);
    startTransition(async () => {
      const result = await sendAction(removeReview(productId, id));

      if (result.status === 'success') {
        toast.success('Sua avaliação foi excluída.');
      }
      // Em uma transição, a tela muda junto com a lista atualizada
      startTransition(() => {
        if (result.status === 'failed' || result.status === 'invalid') {
          return setFailure(
            `Sua avaliação não foi excluída. ${'message' in result ? result.message : ''}`,
          );
        }

        // O diálogo devolve o foco ao botão, que pode sumir com a avaliação
        dialogRef.current?.close();
        setNextFocus({ id: TITLE_ID });

        switch (result.status) {
          case 'success':
            return setChosenRating(undefined);
          case 'not-found':
            return setFailure('Sua avaliação já tinha sido excluída.');
          case 'forbidden':
            return setFailure(
              `Sua avaliação não foi excluída. ${result.message}`,
            );
        }
      });
    });
  }

  function scrollList(direction: 1 | -1) {
    const list = listRef.current;

    list?.scrollBy({ left: direction * list.clientWidth * 0.8 });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-[clamp(32px,6vw,96px)] gap-y-7">
        <div className="flex flex-[1_1_300px] flex-col gap-[18px]">
          <h2 id={TITLE_ID} tabIndex={-1} className="text-3xl font-semibold">
            Avaliações
          </h2>
          {count > 0 ? (
            <div className="flex flex-wrap items-center gap-x-[22px] gap-y-3">
              <span className="text-rating font-bold">
                {formatAverage(average)}
              </span>
              <div className="flex flex-col gap-1.5">
                <Stars
                  value={average}
                  label={`Média ${formatAverage(average)} de 5`}
                  size={32}
                />
                <span className="text-lg">{formatReviewCount(count)}</span>
              </div>
            </div>
          ) : (
            <p className="text-lg">
              Ninguém avaliou esta peça ainda. Conte como ela é para ajudar quem
              está em dúvida.
            </p>
          )}
        </div>
        {count > 0 && (
          <div className="min-w-0 flex-[1_1_300px]">
            <RatingBars
              bars={bars}
              total={count}
              selected={filter}
              onSelect={setChosenRating}
            />
          </div>
        )}
      </div>
      <p role="status" className="text-danger font-medium empty:-mb-8">
        {/* Com o diálogo aberto, a falha aparece nele */}
        {!deletingId && failure}
      </p>
      {count > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3
                id={COMMENTS_TITLE_ID}
                tabIndex={-1}
                className="text-xl leading-[1.3] font-semibold tracking-[-0.02em]"
              >
                Comentários
              </h3>
              {filter && (
                <p className="flex flex-wrap items-center gap-x-3.5 font-medium">
                  Mostrando só {formatStars(filter)}
                  <button
                    type="button"
                    onClick={() => {
                      setChosenRating(undefined);
                      setNextFocus({ id: COMMENTS_TITLE_ID });
                    }}
                    className="h-11 underline underline-offset-4"
                  >
                    Ver todas
                  </button>
                </p>
              )}
            </div>
            {visible.length > 1 && (
              <div className="flex gap-2">
                <ScrollButton
                  label="Comentários anteriores"
                  path="M15 5l-7 7 7 7"
                  onClick={() => scrollList(-1)}
                />
                <ScrollButton
                  label="Próximos comentários"
                  path="M9 5l7 7-7 7"
                  onClick={() => scrollList(1)}
                />
              </div>
            )}
          </div>
          <ul
            ref={listRef}
            aria-labelledby={COMMENTS_TITLE_ID}
            // Rola com as setas do teclado
            tabIndex={0}
            className="-mx-1 flex snap-x snap-mandatory scroll-px-1 gap-4 overflow-x-auto scroll-smooth px-1 pt-1 pb-[18px] [scrollbar-color:var(--rail)_transparent] [scrollbar-width:thin] motion-reduce:scroll-auto"
          >
            {visible.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                editButtonId={EDIT_BUTTON_ID}
                isLocked={isDeleting}
                // Durante a edição, os botões ficam no formulário
                onEdit={
                  isEditing
                    ? undefined
                    : () => {
                        if (isDeleting) return;
                        setFailure(undefined);
                        setIsEditing(true);
                      }
                }
                onDelete={() => {
                  if (isDeleting) return;
                  setFailure(undefined);
                  setDeletingId(review.id);
                }}
              />
            ))}
          </ul>
        </div>
      )}
      <div className="border-muted border-t-2 border-dashed pt-7">
        {notice ??
          (own && !isEditing ? (
            <p>
              Você já avaliou esta peça. Sua avaliação é a primeira da lista.
            </p>
          ) : (
            // Sem `key`: se a avaliação surgir ou sumir em outra aba, o que foi
            // digitado continua aqui
            <ReviewForm
              productId={productId}
              review={own}
              onSave={() => {
                setChosenRating(undefined);
                setFailure(undefined);
                closeForm(EDIT_BUTTON_ID);
              }}
              onConflict={() => setIsEditing(true)}
              onNotFound={() => setIsEditing(false)}
              onForbidden={(message) => {
                setFailure(`Sua avaliação não foi salva. ${message}`);
                closeForm(TITLE_ID);
              }}
              onCancel={isEditing ? () => closeForm(EDIT_BUTTON_ID) : undefined}
            />
          ))}
      </div>
      {deletingId && (
        <DeleteDialog
          ref={dialogRef}
          title="Excluir sua avaliação?"
          description="Sua nota e seu comentário saem da página desta peça. Não dá para desfazer."
          confirmLabel="Excluir avaliação"
          isPending={isDeleting}
          failure={failure}
          onConfirm={() => confirmDelete(deletingId)}
          onClose={() => setDeletingId(undefined)}
        />
      )}
    </>
  );
}

interface ScrollButtonProps {
  label: string;
  path: string;
  onClick: () => void;
}

function ScrollButton({ label, path, onClick }: ScrollButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="border-foreground grid size-12 place-items-center rounded-full border-2"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </button>
  );
}
