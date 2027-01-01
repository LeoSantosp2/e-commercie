import { reviewSchema } from '@/presentation/validations/review.validation';

import { issuesOf } from '../../helpers/zod';

describe('reviewSchema', () => {
  it.each([1, 2, 3, 4, 5])(
    'should accept the rating %p without a comment',
    (rating) => {
      expect(reviewSchema.parse({ rating })).toStrictEqual({ rating });
    },
  );

  it.each([
    ['0', 0, 'A nota deve ser de 1 a 5'],
    ['6', 6, 'A nota deve ser de 1 a 5'],
    ['a fraction', 4.5, 'A nota deve ser um número inteiro'],
    ['a numeric string', '5', 'A nota deve ser um número'],
    ['null', null, 'A nota deve ser um número'],
    ['a missing value', undefined, 'A nota é obrigatória'],
  ])('should reject %s as the rating', (_, rating, message) => {
    expect(issuesOf(reviewSchema, { rating })).toEqual({ rating: message });
  });

  it('should trim the comment', () => {
    expect(reviewSchema.parse({ rating: 5, comment: '  Ótimo \n' })).toEqual({
      rating: 5,
      comment: 'Ótimo',
    });
  });

  it('should accept a comment with 1000 characters after trimming', () => {
    const comment = 'a'.repeat(1000);

    expect(reviewSchema.parse({ rating: 5, comment: ` ${comment} ` })).toEqual({
      rating: 5,
      comment,
    });
  });

  it.each([
    [
      'with 1001 characters',
      'a'.repeat(1001),
      'O comentário deve ter no máximo 1000 caracteres',
    ],
    ['that is empty', '', 'O comentário não pode estar vazio'],
    ['with only spaces', '   ', 'O comentário não pode estar vazio'],
    [
      'with a null character',
      'Muito\0bom',
      'O comentário contém um caractere inválido',
    ],
    ['that is null', null, 'O comentário deve ser um texto'],
    ['that is not a string', 10, 'O comentário deve ser um texto'],
  ])('should reject a comment %s', (_, comment, message) => {
    expect(issuesOf(reviewSchema, { rating: 5, comment })).toEqual({
      comment: message,
    });
  });

  it('should discard unknown fields', () => {
    expect(
      reviewSchema.parse({
        rating: 5,
        customerId: 'other',
        productId: 'other',
      }),
    ).toStrictEqual({ rating: 5 });
  });
});
