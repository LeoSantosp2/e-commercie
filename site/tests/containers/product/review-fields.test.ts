// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { readReview, REVIEW_FIELDS } from '@/containers/product/review-fields';
import { getFormErrors } from '@/utils/form-fields';

const RATING_ERROR = 'Escolha uma nota de 1 a 5 estrelas.';
const EMPTY_ERROR = 'Escreva um comentário.';
const LENGTH_ERROR = 'Reduza o comentário para até 500 caracteres.';

const getErrors = (input: unknown) =>
  getFormErrors(REVIEW_FIELDS, readReview(input));

describe('readReview', () => {
  it('should keep only the rating and the comment, without outer spaces', () => {
    expect(
      readReview({ rating: 4, comment: ' \nTecido\n macio ', id: 'x' }),
    ).toStrictEqual({ rating: 4, comment: 'Tecido\n macio' });
  });

  it('should remove the null character, which the API refuses', () => {
    expect(readReview({ rating: 4, comment: '\0 Tecido\0 macio\0' })).toEqual({
      rating: 4,
      comment: 'Tecido macio',
    });
  });

  it.each([
    { input: undefined },
    { input: null },
    { input: 'texto' },
    { input: { rating: '5', comment: 5 } },
    { input: { rating: [5], comment: ['Tecido macio'] } },
  ])('should turn $input into an invalid review', ({ input }) => {
    expect(readReview(input)).toStrictEqual({ rating: 0, comment: '' });
    expect(getErrors(input)).toEqual({
      rating: RATING_ERROR,
      comment: EMPTY_ERROR,
    });
  });
});

describe('REVIEW_FIELDS', () => {
  it.each([1, 2, 3, 4, 5])('should accept the rating %i', (rating) => {
    expect(getErrors({ rating, comment: 'Boa' })).toEqual({});
  });

  it.each([0, 6, -1, 4.5, NaN, Infinity])(
    'should refuse the rating %d',
    (rating) => {
      expect(getErrors({ rating, comment: 'Boa' })).toEqual({
        rating: RATING_ERROR,
      });
    },
  );

  it.each([
    { name: '1 character', comment: 'a', error: undefined },
    { name: '500 characters', comment: 'a'.repeat(500), error: undefined },
    {
      name: '500 characters and outer spaces',
      comment: ` ${'a'.repeat(500)} `,
      error: undefined,
    },
    {
      name: '501 characters',
      comment: 'a'.repeat(501),
      error: LENGTH_ERROR,
    },
    { name: 'only spaces', comment: ' \n\t ', error: EMPTY_ERROR },
    { name: 'only null characters', comment: '\0\0', error: EMPTY_ERROR },
  ])('should validate a comment with $name', ({ comment, error }) => {
    expect(getErrors({ rating: 5, comment }).comment).toBe(error);
  });
});
