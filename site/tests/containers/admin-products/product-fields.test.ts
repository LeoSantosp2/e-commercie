import { describe, expect, it } from 'vitest';

import {
  EMPTY_PRODUCT,
  PRODUCT_FIELDS,
  readProductValues,
  toNewProduct,
  toProductValues,
  type ProductValues,
} from '@/containers/admin-products/product-fields';
import { getFormErrors } from '@/utils/form-fields';

import { buildProduct, uuid } from '../../helpers/factories';

const VALID: ProductValues = {
  name: 'Camiseta básica',
  description: 'Camiseta de algodão',
  categoryId: uuid(900),
  price: '5990',
  stocks: { P: '10', M: '', G: '0', GG: '' },
};
const NO_STOCK = { P: '', M: '', G: '', GG: '' };

const getErrors = (changes: Partial<ProductValues>) =>
  getFormErrors(PRODUCT_FIELDS, { ...VALID, ...changes });

describe('PRODUCT_FIELDS', () => {
  it('should ask for every field of an empty product, in screen order', () => {
    // Em pares, porque a ordem define qual campo recebe o foco
    expect(
      Object.entries(getFormErrors(PRODUCT_FIELDS, EMPTY_PRODUCT)),
    ).toEqual([
      ['name', 'Digite o nome do produto.'],
      ['description', 'Escreva uma descrição.'],
      ['categoryId', 'Escolha uma categoria.'],
      ['price', 'Digite um preço maior que zero.'],
      ['stocks', 'Digite a quantidade de pelo menos um tamanho.'],
    ]);
  });

  it.each<Partial<ProductValues>>([
    {},
    { price: '1' },
    { price: '99999999' },
    { stocks: { ...NO_STOCK, GG: '0' } },
    { stocks: { P: '9999', M: '9999', G: '9999', GG: '9999' } },
  ])('should accept %j', (changes) => {
    expect(getErrors(changes)).toEqual({});
  });

  it.each<[keyof ProductValues, Partial<ProductValues>]>([
    ['name', { name: '  \n' }],
    ['description', { description: '  \n' }],
    ['categoryId', { categoryId: 'camisetas' }],
    ['categoryId', { categoryId: `${uuid(900)}/x` }],
    ['price', { price: '0' }],
    ['price', { price: '00000000' }],
    ['price', { price: '100000000' }],
    ['price', { price: '-1' }],
    ['price', { price: '59,90' }],
    ['price', { price: '1e3' }],
    ['price', { price: '0x10' }],
    ['stocks', { stocks: { ...VALID.stocks, M: '10000' } }],
    ['stocks', { stocks: { ...VALID.stocks, M: '-1' } }],
    ['stocks', { stocks: { ...VALID.stocks, M: '1.5' } }],
    ['stocks', { stocks: { ...VALID.stocks, M: 'x' } }],
  ])('should refuse only the %s with %j', (name, changes) => {
    expect(Object.keys(getErrors(changes))).toEqual([name]);
  });
});

describe('toProductValues', () => {
  it('should fill the form, with zero for a size the API leaves out', () => {
    const product = buildProduct({
      stocks: [
        { size: 'GG', quantity: 3 },
        { size: 'P', quantity: 10 },
      ],
    });

    expect(toProductValues(product)).toStrictEqual({
      name: product.name,
      description: product.description,
      categoryId: product.categoryId,
      price: '5990',
      stocks: { P: '10', M: '0', G: '0', GG: '3' },
    });
  });

  it('should give a sold out product values that can be saved', () => {
    const values = toProductValues(buildProduct({ stocks: [] }));

    expect(getFormErrors(PRODUCT_FIELDS, values)).toEqual({});
  });
});

describe('readProductValues', () => {
  it('should trim the texts and ignore what is not a field', () => {
    expect(
      readProductValues({
        name: ' Camiseta básica ',
        description: '\nCamiseta de algodão ',
        categoryId: ` ${uuid(900)} `,
        price: ' 5990 ',
        stocks: { P: ' 10 ', G: '0', XG: '5' },
        id: uuid(1),
      }),
    ).toStrictEqual(VALID);
  });

  it.each([
    undefined,
    null,
    1,
    true,
    'texto',
    [],
    [VALID],
    {},
    { stocks: null },
    { stocks: '10' },
    { stocks: ['10'] },
    {
      name: 1,
      description: ['x'],
      categoryId: {},
      price: 5990,
      stocks: { P: 10, M: null, G: ['1'], GG: {} },
    },
  ])('should read %j as an empty product', (input) => {
    expect(readProductValues(input)).toStrictEqual(EMPTY_PRODUCT);
  });

  it('should read a form as an empty product', () => {
    const form = new FormData();
    form.set('name', 'Camiseta');

    expect(readProductValues(form)).toStrictEqual(EMPTY_PRODUCT);
  });
});

describe('toNewProduct', () => {
  it('should send numbers, with zero for each blank size', () => {
    expect(toNewProduct(VALID)).toStrictEqual({
      name: 'Camiseta básica',
      description: 'Camiseta de algodão',
      categoryId: uuid(900),
      price: 5990,
      stocks: [
        { size: 'P', quantity: 10 },
        { size: 'M', quantity: 0 },
        { size: 'G', quantity: 0 },
        { size: 'GG', quantity: 0 },
      ],
    });
  });
});
