import { imageSchema } from '@/presentation/validations/image.validation';

import { issuesOf } from '../../helpers/zod';

describe('imageSchema', () => {
  it('should accept a valid position and flag', () => {
    expect(imageSchema.parse({ position: 0, isPrimary: true })).toEqual({
      position: 0,
      isPrimary: true,
    });
  });

  it('should reject a negative position', () => {
    expect(issuesOf(imageSchema, { position: -1, isPrimary: false })).toEqual({
      position: 'A posição não pode ser negativa',
    });
  });

  it('should reject a fractional position and a non boolean flag', () => {
    expect(
      Object.keys(issuesOf(imageSchema, { position: 1.5, isPrimary: 'yes' })),
    ).toEqual(['position', 'isPrimary']);
  });
});
