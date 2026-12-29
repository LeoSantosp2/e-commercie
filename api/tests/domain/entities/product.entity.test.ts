import { SIZES, removeAccents } from '@/domain/entities/product.entity';
import { Size } from '@/generated/prisma/enums';

describe('SIZES', () => {
  // O domínio não importa o Prisma, então nada além deste teste os sincroniza
  it('should match the Size enum of the database in the same order', () => {
    expect(SIZES).toEqual(Object.values(Size));
  });
});

describe('removeAccents', () => {
  // Os escapes distinguem as formas composta e decomposta do mesmo texto
  it.each([
    ['composed letters', 'cal\u00e7a t\u00eanis', 'calca tenis'],
    ['decomposed letters', 'calc\u0327a te\u0302nis', 'calca tenis'],
    ['uppercase letters', 'CAL\u00c7A T\u00caNIS', 'CALCA TENIS'],
    ['every Portuguese accent', 'áàâãéêíóôõúüç', 'aaaaeeiooouuc'],
    ['two accents on one letter', '\u1ebf', 'e'],
    ['the first and last marks of the range', 'a\u0300b\u036f', 'ab'],
    ['accents without a letter', '\u0301', ''],
  ])('should remove the accents from %s', (_, text, expected) => {
    expect(removeAccents(text)).toBe(expected);
  });

  it.each([
    ['unaccented text', 'Camisa Polo'],
    ['spaces, punctuation and wildcards', String.raw`  50%_a\b - "x"  `],
    ['letters that are not accented variants', '\u00df\u00f8\u00e6'],
    ['the neighbors of the mark range', '\u02ff\u0370'],
    ['an empty text', ''],
  ])('should keep %s unchanged', (_, text) => {
    expect(removeAccents(text)).toBe(text);
  });
});
