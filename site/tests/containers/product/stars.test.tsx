import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RatingLink } from '@/containers/product/rating-link';
import { Stars } from '@/containers/product/stars';

describe('Stars', () => {
  it.each([
    { value: 0, width: '0%' },
    { value: 4.3, width: '86%' },
    { value: 5, width: '100%' },
  ])('should paint $width of the stars for $value', ({ value, width }) => {
    render(<Stars value={value} label="Nota" size={20} />);

    const image = screen.getByRole('img', { name: 'Nota' });
    expect(image).toHaveStyle({ width: '100px' });
    // As pintadas ficam por cima das vazias, cortadas na nota
    expect((image.lastElementChild as HTMLElement).style.width).toBe(width);
  });
});

describe('RatingLink', () => {
  const getLink = () => screen.getByRole('link');

  it.each([
    {
      name: 'the average and the count',
      ratings: [5, 4, 4],
      text: '4,3 (3 avaliações)',
      stars: 'Média 4,3 de 5',
    },
    {
      name: 'a single review',
      ratings: [5],
      text: '5,0 (1 avaliação)',
      stars: 'Média 5,0 de 5',
    },
  ])('should lead to the reviews with $name', ({ ratings, text, stars }) => {
    render(<RatingLink reviews={ratings.map((rating) => ({ rating }))} />);

    expect(getLink()).toHaveAttribute('href', '#avaliacoes');
    expect(getLink()).toHaveTextContent(text);
    expect(screen.getByRole('img', { name: stars })).toBeInTheDocument();
  });

  it.each([
    { name: 'there are none', reviews: [], text: 'Ainda sem avaliações' },
    { name: 'they failed', reviews: undefined, text: 'Ver avaliações' },
  ])('should show no rating when $name', ({ reviews, text }) => {
    render(<RatingLink reviews={reviews} />);

    expect(getLink()).toHaveAttribute('href', '#avaliacoes');
    expect(getLink()).toHaveAccessibleName(text);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
