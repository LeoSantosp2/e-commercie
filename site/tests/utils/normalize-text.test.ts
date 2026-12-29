import { describe, expect, it } from 'vitest';

import { normalizeText } from '@/utils/normalize-text';

describe('normalizeText', () => {
  it.each([
    ['  Calça JEANS ', 'calca jeans'],
    ['MOLETOM', 'moletom'],
    ['Peça única à mão', 'peca unica a mao'],
    ['camiseta 100% algodão', 'camiseta 100% algodao'],
    ['calc\u0327a', 'calca'],
    ['   ', ''],
    ['\u0301', ''],
    // Soltos, não são acentos de uma letra: a busca por eles não fica vazia
    ['^', '^'],
    ['´', '´'],
    ['`', '`'],
    ['¨', '¨'],
  ])('should turn %j into %j', (text, expected) => {
    expect(normalizeText(text)).toBe(expected);
  });
});
