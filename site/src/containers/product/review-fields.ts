import type { NewReview } from '@/types/review';
import type { FieldRule } from '@/utils/form-fields';

/** Limite da loja. A API aceita até 1000, então pode haver comentário maior. */
export const COMMENT_MAX_LENGTH = 500;

/** Na ordem da tela. As duas regras do comentário nunca falham juntas. */
export const REVIEW_FIELDS: FieldRule<NewReview>[] = [
  {
    name: 'rating',
    error: 'Escolha uma nota de 1 a 5 estrelas.',
    isValid: ({ rating }) =>
      Number.isInteger(rating) && rating >= 1 && rating <= 5,
  },
  {
    name: 'comment',
    error: 'Escreva um comentário.',
    isValid: ({ comment }) => comment.length > 0,
  },
  {
    name: 'comment',
    error: `Reduza o comentário para até ${COMMENT_MAX_LENGTH} caracteres.`,
    isValid: ({ comment }) => comment.length <= COMMENT_MAX_LENGTH,
  },
];

/**
 * Aceita qualquer valor porque também recebe a entrada das Server Actions. Sem
 * nota, ela é zero, que é inválida.
 */
export function readReview(input: unknown): NewReview {
  const { rating, comment } = (input ?? {}) as Record<string, unknown>;

  return {
    rating: typeof rating === 'number' ? rating : 0,
    // A API recusa o caractere nulo, que não aparece na tela
    comment:
      typeof comment === 'string' ? comment.replaceAll('\0', '').trim() : '',
  };
}
