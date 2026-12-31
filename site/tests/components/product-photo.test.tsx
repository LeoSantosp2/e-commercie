import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProductPhoto } from '@/components/product-photo';

import { buildImage } from '../helpers/factories';
import { getDecorativePaths } from '../helpers/image';

describe('ProductPhoto', () => {
  it.each([
    ['no photo', {}, []],
    [
      'a stored photo',
      { image: buildImage({ storageKey: 'azul.webp' }) },
      ['/uploads/azul.webp'],
    ],
    ['a file not sent yet', { fileUrl: 'blob:nova.png' }, ['nova.png']],
    [
      'the file over the stored photo',
      { image: buildImage(), fileUrl: 'blob:nova.png' },
      ['nova.png'],
    ],
  ])('should show %s', (_, props, paths) => {
    const { container } = render(<ProductPhoto {...props} className="" />);

    expect(getDecorativePaths(container)).toEqual(paths);
  });

  // Define qual arquivo o navegador baixa
  it.each([
    [undefined, '290px'],
    ['48px', '48px'],
  ])('should turn the size %s into %s', (sizes, expected) => {
    render(<ProductPhoto image={buildImage()} className="" sizes={sizes} />);

    expect(screen.getByRole('presentation')).toHaveAttribute('sizes', expected);
  });
});
