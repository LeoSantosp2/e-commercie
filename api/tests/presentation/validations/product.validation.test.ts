import { productSchema } from '@/presentation/validations/product.validation';

import { issuesOf } from '../../helpers/zod';

const valid = {
  name: ' Notebook ',
  description: ' Notebook com 16GB de RAM ',
  price: 499990,
  categoryId: ' category-id ',
  stocks: [
    { size: 'P', quantity: 10 },
    { size: 'GG', quantity: 0 },
  ],
};

describe('productSchema', () => {
  it('should trim the texts of a valid product', () => {
    expect(productSchema.parse(valid)).toEqual({
      name: 'Notebook',
      description: 'Notebook com 16GB de RAM',
      price: 499990,
      categoryId: 'category-id',
      stocks: valid.stocks,
    });
  });

  it('should report the blank fields and a zero price', () => {
    expect(
      issuesOf(productSchema, {
        name: ' ',
        description: ' ',
        price: 0,
        categoryId: ' ',
        stocks: [],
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

  // A coluna price é INTEGER (32 bits) no PostgreSQL
  it('should accept the largest price the column supports', () => {
    expect(productSchema.parse({ ...valid, price: 2147483647 }).price).toBe(
      2147483647,
    );
  });

  it('should reject a price above what the column supports', () => {
    expect(issuesOf(productSchema, { ...valid, price: 2147483648 })).toEqual({
      price: 'O preço não pode ser maior que 2147483647',
    });
  });

  it('should accept an empty stock list', () => {
    expect(productSchema.parse({ ...valid, stocks: [] }).stocks).toEqual([]);
  });

  it('should accept one stock for each size', () => {
    const stocks = ['P', 'M', 'G', 'GG'].map((size) => ({ size, quantity: 1 }));

    expect(productSchema.parse({ ...valid, stocks }).stocks).toEqual(stocks);
  });

  it('should discard unknown stock fields', () => {
    const stocks = [
      { size: 'P', quantity: 1, id: 'stock-id', productId: 'other-product' },
    ];

    expect(productSchema.parse({ ...valid, stocks }).stocks).toEqual([
      { size: 'P', quantity: 1 },
    ]);
  });

  it('should reject a quantity sent as text', () => {
    expect(
      issuesOf(productSchema, {
        ...valid,
        stocks: [{ size: 'P', quantity: '10' }],
      }),
    ).toEqual({ 'stocks.0.quantity': 'A quantidade deve ser um número' });
  });

  it('should reject a null quantity as a wrong type, not as missing', () => {
    expect(
      issuesOf(productSchema, {
        ...valid,
        stocks: [{ size: 'P', quantity: null }],
      }),
    ).toEqual({ 'stocks.0.quantity': 'A quantidade deve ser um número' });
  });

  // A coluna quantity é INTEGER (32 bits) no PostgreSQL
  it('should accept the largest quantity the column supports', () => {
    const stocks = [{ size: 'P', quantity: 2147483647 }];

    expect(productSchema.parse({ ...valid, stocks }).stocks).toEqual(stocks);
  });

  it('should reject a quantity above what the column supports', () => {
    expect(
      issuesOf(productSchema, {
        ...valid,
        stocks: [{ size: 'P', quantity: 2147483648 }],
      }),
    ).toEqual({
      'stocks.0.quantity': 'A quantidade não pode ser maior que 2147483647',
    });
  });

  it('should require the stock list', () => {
    expect(issuesOf(productSchema, { ...valid, stocks: undefined })).toEqual({
      stocks: 'O estoque é obrigatório',
    });
  });

  it('should report an unknown size and invalid quantities', () => {
    expect(
      issuesOf(productSchema, {
        ...valid,
        stocks: [
          { size: 'XG', quantity: 1 },
          { size: 'P', quantity: -1 },
          { size: 'M', quantity: 1.5 },
          { size: 'G' },
        ],
      }),
    ).toEqual({
      'stocks.0.size': 'O tamanho deve ser P, M, G ou GG',
      'stocks.1.quantity': 'A quantidade não pode ser negativa',
      'stocks.2.quantity': 'A quantidade deve ser um número inteiro',
      'stocks.3.quantity': 'A quantidade é obrigatória',
    });
  });

  it('should reject repeated sizes', () => {
    expect(
      issuesOf(productSchema, {
        ...valid,
        stocks: [
          { size: 'P', quantity: 1 },
          { size: 'P', quantity: 2 },
        ],
      }),
    ).toEqual({ stocks: 'O estoque não pode ter tamanhos repetidos' });
  });
});
