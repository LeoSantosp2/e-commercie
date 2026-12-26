import { categorySchema } from '@/presentation/validations/category.validation';

import { issuesOf } from '../../helpers/zod';

describe('categorySchema', () => {
  it('should trim the name', () => {
    expect(categorySchema.parse({ name: ' Eletrônicos ' })).toEqual({
      name: 'Eletrônicos',
    });
  });

  it('should reject a blank name', () => {
    expect(issuesOf(categorySchema, { name: '  ' })).toEqual({
      name: 'O nome não pode estar vazio',
    });
  });

  it('should reject a missing name', () => {
    expect(Object.keys(issuesOf(categorySchema, {}))).toEqual(['name']);
  });
});
