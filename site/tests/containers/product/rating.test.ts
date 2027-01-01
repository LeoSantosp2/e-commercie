// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  formatAverage,
  formatReviewCount,
  formatStars,
  summarizeRatings,
} from '@/containers/product/rating';

const summarize = (...ratings: number[]) =>
  summarizeRatings(ratings.map((rating) => ({ rating })));

describe('summarizeRatings', () => {
  it('should count the reviews of each rating, from the best to the worst', () => {
    expect(summarize(5, 3, 5, 1)).toEqual({
      count: 4,
      average: 3.5,
      bars: [
        { rating: 5, count: 2 },
        { rating: 4, count: 0 },
        { rating: 3, count: 1 },
        { rating: 2, count: 0 },
        { rating: 1, count: 1 },
      ],
    });
  });

  it.each([
    { ratings: [5], average: 5 },
    { ratings: [5, 4, 4], average: 4.3 },
    { ratings: [5, 5, 4], average: 4.7 },
    // 4,25 arredonda para cima
    { ratings: [5, 4, 4, 4], average: 4.3 },
  ])(
    'should have the average $average for $ratings',
    ({ ratings, average }) => {
      expect(summarize(...ratings).average).toBe(average);
    },
  );

  it('should be zero, and not NaN, without reviews', () => {
    const { count, average, bars } = summarize();

    expect({ count, average }).toEqual({ count: 0, average: 0 });
    expect(bars.map(({ count }) => count)).toEqual([0, 0, 0, 0, 0]);
  });
});

describe('texts', () => {
  it.each([
    [4.3, '4,3'],
    [5, '5,0'],
  ])('should format the average %d as %s', (average, expected) => {
    expect(formatAverage(average)).toBe(expected);
  });

  it.each([
    [0, '0 avaliações'],
    [1, '1 avaliação'],
    [2, '2 avaliações'],
  ])('should format %i as "%s"', (count, expected) => {
    expect(formatReviewCount(count)).toBe(expected);
  });

  it.each([
    [1, '1 estrela'],
    [2, '2 estrelas'],
  ])('should format the rating %i as "%s"', (rating, expected) => {
    expect(formatStars(rating)).toBe(expected);
  });
});
