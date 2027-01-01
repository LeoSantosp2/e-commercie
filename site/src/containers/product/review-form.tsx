'use client';

import { useId, useState, useTransition } from 'react';
import { toast } from 'react-toastify';

import { getFormErrors, type FormErrors } from '@/utils/form-fields';
import { sendAction } from '@/utils/send-action';

import { addReview, editReview } from './actions';
import { formatStars } from './rating';
import { COMMENT_MAX_LENGTH, readReview, REVIEW_FIELDS } from './review-fields';
import type { ReviewItem } from './review-items';
import { STAR_PATH } from './stars';

/** Na posição de cada nota, de 1 a 5. Zero é a nota ainda não escolhida. */
const RATING_LABELS = [
  'Escolha de 1 a 5',
  'Muito ruim',
  'Ruim',
  'Regular',
  'Boa',
  'Muito boa',
];

interface ReviewFormProps {
  productId: string;
  /** A avaliação a editar. Sem ela, o formulário cria uma. */
  review?: ReviewItem;
  onSave: () => void;
  /** O usuário já tinha avaliado: o formulário passa a editar. */
  onConflict: () => void;
  /** A avaliação não existe mais: o formulário passa a criar. */
  onNotFound: () => void;
  onForbidden: (message: string) => void;
  onCancel?: () => void;
}

/** O que foi digitado continua após um erro. */
export function ReviewForm({
  productId,
  review,
  onSave,
  onConflict,
  onNotFound,
  onForbidden,
  onCancel,
}: ReviewFormProps) {
  const id = useId();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const [wasSubmitted, setWasSubmitted] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const values = readReview({ rating, comment });
  const invalid = getFormErrors(REVIEW_FIELDS, values);
  const errors: FormErrors = wasSubmitted ? invalid : {};
  const { length } = values.comment;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    setWasSubmitted(true);
    setFailure(undefined);

    const field = REVIEW_FIELDS.find(({ name }) => invalid[name]);
    if (field) {
      return event.currentTarget
        .querySelector<HTMLElement>(`[name="${field.name}"]`)
        ?.focus();
    }

    startTransition(async () => {
      const result = await sendAction(
        review
          ? editReview(productId, review.id, values)
          : addReview(productId, values),
      );

      if (result.status === 'success') {
        toast.success(
          review ? 'Avaliação atualizada.' : 'Avaliação enviada. Obrigado!',
        );
      }
      // Em uma transição, a tela muda junto com a lista atualizada
      startTransition(() => {
        switch (result.status) {
          case 'success':
            return onSave();
          case 'already-reviewed':
            setFailure(
              'Você já tinha avaliado esta peça. Salve para trocar a avaliação anterior por esta.',
            );
            return onConflict();
          case 'not-found':
            setFailure(
              review
                ? 'Sua avaliação não existe mais. Envie de novo para publicar esta.'
                : 'Esta peça não existe mais.',
            );
            return onNotFound();
          case 'forbidden':
            return onForbidden(result.message);
          case 'invalid':
            // As regras são as mesmas daqui: só a API pode ter outra
            return setFailure(Object.values(result.errors).join(' '));
          default:
            return setFailure(result.message);
        }
      });
    });
  }

  function getSubmitLabel() {
    if (isPending) return review ? 'Salvando...' : 'Enviando...';

    return review ? 'Salvar avaliação' : 'Enviar avaliação';
  }

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      onSubmit={handleSubmit}
      className="grid gap-x-[clamp(32px,5vw,80px)] gap-y-3.5 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"
    >
      <div className="flex flex-col gap-2.5">
        <h3
          id={`${id}-title`}
          className="text-xl leading-[1.3] font-semibold tracking-[-0.02em]"
        >
          {review ? 'Editar sua avaliação' : 'Avalie esta peça'}
        </h3>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          <div
            role="radiogroup"
            aria-label="Sua nota"
            aria-required="true"
            aria-invalid={!!errors.rating}
            aria-describedby={errors.rating && `${id}-rating-error`}
            className="-ml-[5px] flex"
          >
            {[1, 2, 3, 4, 5].map((option) => (
              <label
                key={option}
                className={`hover:fill-star hover:stroke-star has-focus-visible:outline-accent has-[~label:hover]:fill-star has-[~label:hover]:stroke-star relative grid size-11 place-items-center rounded-[10px] has-focus-visible:outline-3 ${option <= rating ? 'fill-star stroke-star' : 'stroke-muted fill-none'}`}
              >
                <input
                  type="radio"
                  name="rating"
                  value={option}
                  checked={option === rating}
                  aria-label={formatStars(option)}
                  onChange={() => {
                    if (!isPending) setRating(option);
                  }}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={STAR_PATH} />
                </svg>
              </label>
            ))}
          </div>
          <span aria-live="polite" className="font-medium">
            {RATING_LABELS[rating]}
          </span>
        </div>
        {errors.rating && (
          <p
            id={`${id}-rating-error`}
            className="text-danger text-sm leading-[1.4]"
          >
            {errors.rating}
          </p>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-comment`} className="font-medium">
            Comentário
          </label>
          <textarea
            id={`${id}-comment`}
            name="comment"
            rows={3}
            required
            value={comment}
            readOnly={isPending}
            // O botão "Editar", que abriu o formulário, acabou de sumir
            autoFocus={!!review}
            placeholder="O que você achou do tecido e do caimento?"
            aria-invalid={!!errors.comment}
            aria-describedby={`${id}-comment-length ${id}-comment-error`}
            onChange={(event) => setComment(event.target.value)}
            className="border-muted text-input placeholder:text-muted focus-visible:border-accent aria-invalid:border-danger w-full resize-y border-b-2 py-1.5 focus-visible:shadow-[0_2px_0_var(--color-accent)] focus-visible:outline-none"
          />
          {/* Sem `maxLength`, que cortaria um texto colado sem avisar */}
          <span
            id={`${id}-comment-length`}
            className={`self-end text-sm ${length > COMMENT_MAX_LENGTH ? 'text-danger' : 'text-muted'}`}
          >
            {length} de {COMMENT_MAX_LENGTH}
          </span>
          <p
            id={`${id}-comment-error`}
            className="text-danger text-sm leading-[1.4] empty:hidden"
          >
            {errors.comment}
          </p>
        </div>
        <p role="status" className="text-danger font-medium empty:-mb-2.5">
          {failure}
        </p>
        <div className="flex flex-wrap items-center gap-x-[22px] gap-y-2">
          <button
            type="submit"
            // `disabled` tiraria o foco do botão durante o envio
            aria-disabled={isPending}
            className="bg-accent text-accent-foreground h-[52px] rounded-full px-[26px] font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
          >
            {getSubmitLabel()}
          </button>
          {onCancel && (
            <button
              type="button"
              disabled={isPending}
              onClick={onCancel}
              className="h-11 font-medium underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Cancelar
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
