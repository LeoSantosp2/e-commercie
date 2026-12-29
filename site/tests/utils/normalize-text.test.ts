import { describe, expect, it } from 'vitest';

import { normalizeText } from '@/utils/normalize-text';

describe('normalizeText', () => {
  it.each([
    ['  Calça JEANS ', 'calca jeans'],
    ['MOLETOM', 'moletom'],
    ['Peça única à mão', 'peca unica a mao'],
    ['camiseta 100% algodão', 'camiseta 100% algodao'],
    ['   ', ''],
  ])('should turn %j into %j', (text, expected) => {
    expect(normalizeText(text)).toBe(expected);
  });
});
