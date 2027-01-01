import type { ReviewItem } from '@/containers/product/review-items';
import type { Category } from '@/types/category';
import type { Address, Customer } from '@/types/customer';
import type { Employee } from '@/types/employee';
import type { ProductImage } from '@/types/image';
import type { Product } from '@/types/product';
import type { Review } from '@/types/review';

const DATE = '2026-01-01T12:00:00.000Z';

/** UUID previsível: o mesmo número gera sempre o mesmo id. */
export function uuid(number: number) {
  return `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
}

export function buildCategory(changes: Partial<Category> = {}): Category {
  return {
    id: uuid(900),
    name: 'Camisetas',
    createdAt: DATE,
    updatedAt: DATE,
    ...changes,
  };
}

export function buildProduct(changes: Partial<Product> = {}): Product {
  return {
    id: uuid(1),
    name: 'Camiseta básica',
    description: 'Camiseta de algodão com gola redonda',
    price: 5990,
    categoryId: uuid(900),
    stocks: [
      { size: 'P', quantity: 10 },
      { size: 'M', quantity: 5 },
    ],
    createdAt: DATE,
    updatedAt: DATE,
    ...changes,
  };
}

export function buildEmployee(changes: Partial<Employee> = {}): Employee {
  return {
    id: uuid(500),
    name: 'João Souza',
    email: 'joao@empresa.com',
    createdAt: DATE,
    updatedAt: DATE,
    ...changes,
  };
}

export function buildAddress(changes: Partial<Address> = {}): Address {
  return {
    id: uuid(300),
    address: 'Rua das Flores',
    number: 123,
    complement: 'Apto 45',
    neighborhood: 'Centro',
    zipCode: '01001000',
    city: 'São Paulo',
    state: 'SP',
    createdAt: DATE,
    updatedAt: DATE,
    ...changes,
  };
}

/** Os dados que a API documenta que podem faltar em um endereço. */
export const EMPTY_ADDRESS = {
  address: null,
  number: null,
  complement: null,
  neighborhood: null,
  zipCode: null,
  city: null,
  state: null,
};

export function buildCustomer(changes: Partial<Customer> = {}): Customer {
  return {
    id: uuid(200),
    name: 'Maria Silva',
    email: 'maria@email.com',
    cpf: '12345678909',
    phoneNumber: '11987654321',
    dateOfBirth: '1990-05-20T00:00:00.000Z',
    addresses: [],
    createdAt: DATE,
    updatedAt: DATE,
    ...changes,
  };
}

export function buildImage(changes: Partial<ProductImage> = {}): ProductImage {
  return {
    id: uuid(700),
    storageKey: 'foto.webp',
    position: 0,
    isPrimary: true,
    productId: uuid(1),
    createdAt: DATE,
    updatedAt: DATE,
    ...changes,
  };
}

/** Como a API devolve, com os dados do autor. */
export function buildReview(changes: Partial<Review> = {}): Review {
  return {
    id: uuid(800),
    rating: 5,
    comment: 'Tecido macio e ótimo caimento',
    productId: uuid(1),
    customerId: uuid(200),
    customerName: 'Maria Silva',
    createdAt: DATE,
    updatedAt: DATE,
    ...changes,
  };
}

/** Como o navegador recebe. */
export function buildReviewItem(changes: Partial<ReviewItem> = {}): ReviewItem {
  return {
    id: uuid(800),
    rating: 5,
    comment: 'Tecido macio e ótimo caimento',
    author: 'Maria S.',
    date: '1 de janeiro de 2026',
    isOwn: false,
    ...changes,
  };
}

/** `count` produtos, com ids e nomes numerados a partir de 1. */
export function buildProducts(count: number) {
  return Array.from({ length: count }, (_, index) =>
    buildProduct({ id: uuid(index + 1), name: `Peça ${index + 1}` }),
  );
}
