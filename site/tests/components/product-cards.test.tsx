import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HangingProduct } from '@/components/hanging-product';
import { ProductCard } from '@/components/product-card';
import type { ProductWithImage } from '@/types/product';

import { buildImage, buildProduct, uuid } from '../helpers/factories';
import { getDecorativePaths } from '../helpers/image';

const CARDS = [
  { name: 'HangingProduct', Card: HangingProduct },
  {
    name: 'ProductCard',
    Card: (props: ProductWithImage) => (
      <ProductCard {...props} imageWidth="max-w-[190px]" />
    ),
  },
];

describe.each(CARDS)('$name', ({ Card }) => {
  it('should show the price in reais and lead to the product page', () => {
    render(<Card product={buildProduct({ price: 123456 })} />);

    expect(
      screen.getByRole('link', { name: 'Camiseta básica' }),
    ).toHaveAttribute('href', `/produto/${uuid(1)}`);
    expect(screen.getByText('R$ 1.234,56')).toBeInTheDocument();
    expect(screen.queryByText('Esgotado')).not.toBeInTheDocument();
  });

  it('should warn when every size is out of stock', () => {
    const product = buildProduct({ stocks: [{ size: 'P', quantity: 0 }] });

    render(<Card product={product} />);

    expect(screen.getByText('Esgotado')).toBeInTheDocument();
  });

  it('should load the photo from /uploads as decorative', () => {
    const { container } = render(
      <Card
        product={buildProduct()}
        image={buildImage({ storageKey: 'azul.webp' })}
      />,
    );

    expect(getDecorativePaths(container)).toEqual(['/uploads/azul.webp']);
  });

  it('should not request a photo when the product has none', () => {
    const { container } = render(<Card product={buildProduct()} />);

    expect(container.querySelector('img')).toBeNull();
  });
});
