import type { NewProduct, Product, Size } from '@/types/product';
import type { FieldRule } from '@/utils/form-fields';
import { isUuid } from '@/utils/is-uuid';
import { SIZES } from '@/utils/sizes';

export const PRICE_DIGITS = 8;
export const STOCK_DIGITS = 4;

/** Os valores como foram digitados. */
export interface ProductValues {
  name: string;
  description: string;
  categoryId: string;
  /** Em centavos, só com dígitos. */
  price: string;
  /** Só com dígitos. Vazio equivale a zero. */
  stocks: Record<Size, string>;
}

interface ProductField extends FieldRule<ProductValues> {
  name: keyof ProductValues;
}

/** Na ordem da tela. */
export const PRODUCT_FIELDS: ProductField[] = [
  {
    name: 'name',
    error: 'Digite o nome do produto.',
    isValid: ({ name }) => name.trim() !== '',
  },
  {
    name: 'description',
    error: 'Escreva uma descrição.',
    isValid: ({ description }) => description.trim() !== '',
  },
  {
    name: 'categoryId',
    error: 'Escolha uma categoria.',
    isValid: ({ categoryId }) => isUuid(categoryId),
  },
  {
    name: 'price',
    error: 'Digite um preço maior que zero.',
    isValid: ({ price }) => isDigits(price, PRICE_DIGITS) && Number(price) > 0,
  },
  {
    name: 'stocks',
    error: 'Digite a quantidade de pelo menos um tamanho.',
    isValid: ({ stocks }) => {
      const filled = Object.values(stocks).filter((quantity) => quantity);

      return (
        filled.length > 0 &&
        filled.every((quantity) => isDigits(quantity, STOCK_DIGITS))
      );
    },
  },
];

function isDigits(text: string, maxLength: number) {
  return /^\d+$/.test(text) && text.length <= maxLength;
}

function buildStocks(getQuantity: (size: Size) => string) {
  return Object.fromEntries(
    SIZES.map((size) => [size, getQuantity(size)]),
  ) as Record<Size, string>;
}

export const EMPTY_PRODUCT: ProductValues = {
  name: '',
  description: '',
  categoryId: '',
  price: '',
  stocks: buildStocks(() => ''),
};

/** Um tamanho que a API não informa não tem estoque. */
export function toProductValues(product: Product): ProductValues {
  const getQuantity = (size: Size) =>
    product.stocks.find((stock) => stock.size === size)?.quantity ?? 0;

  return {
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    price: String(product.price),
    stocks: buildStocks((size) => String(getQuantity(size))),
  };
}

/** Lê a entrada da Server Action, que qualquer pessoa pode chamar. */
export function readProductValues(input: unknown): ProductValues {
  const data = Object(input);
  const stocks = Object(data.stocks);
  const toText = (value: unknown) =>
    typeof value === 'string' ? value.trim() : '';

  return {
    name: toText(data.name),
    description: toText(data.description),
    categoryId: toText(data.categoryId),
    price: toText(data.price),
    stocks: buildStocks((size) => toText(stocks[size])),
  };
}

/** Recebe valores já validados. */
export function toNewProduct({
  price,
  stocks,
  ...texts
}: ProductValues): NewProduct {
  return {
    ...texts,
    price: Number(price),
    stocks: SIZES.map((size) => ({ size, quantity: Number(stocks[size]) })),
  };
}
