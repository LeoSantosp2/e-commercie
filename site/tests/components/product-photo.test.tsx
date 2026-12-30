import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProductPhoto } from '@/components/product-photo';

import { buildImage } from '../helpers/factories';

describe('ProductPhoto', () => {
  // Define qual arquivo o navegador baixa
  it.each([
    [undefined, '290px'],
    ['48px', '48px'],
  ])('should turn the size %s into %s', (sizes, expected) => {
    render(<ProductPhoto image={buildImage()} className="" sizes={sizes} />);

    expect(screen.getByRole('presentation')).toHaveAttribute('sizes', expected);
  });
});
