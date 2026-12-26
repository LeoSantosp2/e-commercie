import { productSchema } from '@/presentation/validations/product.validation';

import { issuesOf } from '../../helpers/zod';

const valid = {
  name: ' Notebook ',
  description: ' Notebook com 16GB de RAM ',
  price: 499990,
  categoryId: ' category-id ',
};

describe('productSchema', () => {
  it('should trim the texts of a valid product', () => {
    expect(productSchema.parse(valid)).toEqual({
      name: 'Notebook',
      description: 'Notebook com 16GB de RAM',
      price: 499990,
      categoryId: 'category-id',
    });
  });

  it('should report the blank fields and a zero price', () => {
    expect(
      issuesOf(productSchema, {
        name: ' ',
        description: ' ',
        price: 0,
        categoryId: ' ',
      }),
    ).toEqual({
      name: 'O nome não pode estar vazio',
      description: 'A descrição não pode estar vazia',
      price: 'O preço não pode estar vazio',
      categoryId: 'A categoria não pode estar vazio',
    });
  });

  it('should reject a fractional price', () => {
    expect(
      Object.keys(issuesOf(productSchema, { ...valid, price: 49.9 })),
    ).toEqual(['price']);
  });
});
