import { SIZES } from '@/domain/entities/product.entity';
import { Size } from '@/generated/prisma/enums';

describe('SIZES', () => {
  // O domínio não importa o Prisma, então nada além deste teste os sincroniza
  it('should match the Size enum of the database in the same order', () => {
    expect(SIZES).toEqual(Object.values(Size));
  });
});
