import { describe, expect, it } from 'vitest';

import { getNameError } from '@/containers/admin-categories/category-name';

import { buildCategory, uuid } from '../../helpers/factories';

const EMPTY = 'Digite o nome da categoria.';
const TAKEN = 'Já existe uma categoria com esse nome.';
const CATEGORIES = [
  buildCategory({ id: uuid(901), name: 'Calças' }),
  buildCategory({ id: uuid(902), name: ' Camisetas ' }),
];

describe('getNameError', () => {
  it.each(['Vestidos', 'Calça', 'Calças jeans', '^'])(
    'should accept %j',
    (name) => {
      expect(getNameError(name, CATEGORIES)).toBeUndefined();
    },
  );

  it.each(['', '  ', '\u0301'])('should require a name, not %j', (name) => {
    expect(getNameError(name, [])).toBe(EMPTY);
  });

  it.each(['Calças', ' calcas ', 'CALÇAS', 'camisetas'])(
    'should not repeat a name with %j',
    (name) => {
      expect(getNameError(name, CATEGORIES)).toBe(TAKEN);
    },
  );

  it('should let a category keep only its own name', () => {
    expect(getNameError('calcas', CATEGORIES, uuid(901))).toBeUndefined();
    expect(getNameError('camisetas', CATEGORIES, uuid(901))).toBe(TAKEN);
  });
});
