import { z } from 'zod';

import { MAX_RATING, MIN_RATING } from '@/domain/entities/review.entity';

const MAX_COMMENT_LENGTH = 1000;
const ratingRange = `A nota deve ser de ${MIN_RATING} a ${MAX_RATING}`;

export const reviewSchema = z.object({
  rating: z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? 'A nota é obrigatória'
          : 'A nota deve ser um número',
    })
    .int('A nota deve ser um número inteiro')
    .min(MIN_RATING, ratingRange)
    .max(MAX_RATING, ratingRange),
  comment: z
    .string('O comentário deve ser um texto')
    .trim()
    .min(1, 'O comentário não pode estar vazio')
    .max(
      MAX_COMMENT_LENGTH,
      `O comentário deve ter no máximo ${MAX_COMMENT_LENGTH} caracteres`,
    )
    // O PostgreSQL não aceita o caractere nulo em textos
    .refine(
      (comment) => !comment.includes('\0'),
      'O comentário contém um caractere inválido',
    )
    .optional(),
});
