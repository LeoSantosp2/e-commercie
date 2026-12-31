import { describe, expect, it } from 'vitest';

import { getImageError } from '@/containers/admin-products/product-images';

import { buildPhoto, MAX_PHOTO_SIZE } from '../../helpers/photos';

describe('getImageError', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])(
    'should accept %s of up to exactly 5 MB',
    (type) => {
      const file = buildPhoto('azul', { type, size: MAX_PHOTO_SIZE });

      expect(getImageError(file)).toBeUndefined();
    },
  );

  it.each([
    [
      'above 5 MB',
      { size: MAX_PHOTO_SIZE + 1 },
      'azul tem mais de 5 MB. Escolha uma foto menor.',
    ],
    ['empty', { size: 0 }, 'azul está vazio. Escolha outra foto.'],
    ['a GIF', { type: 'image/gif' }, 'azul não é uma foto JPEG, PNG ou WebP.'],
    [
      'of an unknown type',
      { type: '' },
      'azul não é uma foto JPEG, PNG ou WebP.',
    ],
  ])('should refuse a file %s', (_, options, message) => {
    expect(getImageError(buildPhoto('azul', options))).toBe(message);
  });
});
