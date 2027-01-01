import { Address } from '@/domain/entities/address.entity';
import { AuthUser, RefreshToken } from '@/domain/entities/auth.entity';
import { Category } from '@/domain/entities/category.entity';
import { Customer } from '@/domain/entities/customer.entity';
import { Employee } from '@/domain/entities/employee.entity';
import { Image } from '@/domain/entities/image.entity';
import { Product } from '@/domain/entities/product.entity';
import { Review } from '@/domain/entities/review.entity';

// Entidades de exemplo. Passe "overrides" para ajustar só o que o teste precisa.

const createdAt = new Date('2026-01-01T00:00:00.000Z');
const updatedAt = new Date('2026-01-02T00:00:00.000Z');

export const IDS = {
  address: '11111111-1111-4111-8111-111111111111',
  category: '22222222-2222-4222-8222-222222222222',
  customer: '33333333-3333-4333-8333-333333333333',
  employee: '44444444-4444-4444-8444-444444444444',
  image: '55555555-5555-4555-8555-555555555555',
  product: '66666666-6666-4666-8666-666666666666',
  user: '77777777-7777-4777-8777-777777777777',
  refreshToken: '88888888-8888-4888-8888-888888888888',
  review: '99999999-9999-4999-8999-999999999999',
} as const;

export const makeAddress = (overrides: Partial<Address> = {}): Address => ({
  id: IDS.address,
  address: 'Rua das Flores',
  number: 100,
  complement: 'Apto 12',
  neighborhood: 'Centro',
  zipCode: '01001000',
  city: 'São Paulo',
  state: 'SP',
  createdAt,
  updatedAt,
  ...overrides,
});

export const makeAuthUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: IDS.user,
  name: 'Maria Silva',
  email: 'maria@email.com',
  passwordHash: 'hashed-password',
  ...overrides,
});

export const makeRefreshToken = (
  overrides: Partial<RefreshToken> = {},
): RefreshToken => ({
  id: IDS.refreshToken,
  userId: IDS.user,
  tokenHash: 'token-hash',
  expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  revokedAt: null,
  createdAt,
  ...overrides,
});

export const makeCategory = (overrides: Partial<Category> = {}): Category => ({
  id: IDS.category,
  name: 'Eletrônicos',
  createdAt,
  updatedAt,
  ...overrides,
});

export const makeCustomer = (overrides: Partial<Customer> = {}): Customer => ({
  id: IDS.customer,
  name: 'Maria Silva',
  email: 'maria@email.com',
  cpf: '52998224725',
  phoneNumber: '11987654321',
  dateOfBirth: new Date('1990-05-20T00:00:00.000Z'),
  addresses: [],
  createdAt,
  updatedAt,
  ...overrides,
});

export const makeEmployee = (overrides: Partial<Employee> = {}): Employee => ({
  id: IDS.employee,
  name: 'João Souza',
  email: 'joao@empresa.com',
  createdAt,
  updatedAt,
  ...overrides,
});

export const makeImage = (overrides: Partial<Image> = {}): Image => ({
  id: IDS.image,
  storageKey: 'image.jpg',
  position: 0,
  isPrimary: false,
  productId: IDS.product,
  createdAt,
  updatedAt,
  ...overrides,
});

export const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: IDS.product,
  name: 'Notebook',
  description: 'Notebook com 16GB de RAM',
  price: 499990,
  categoryId: IDS.category,
  stocks: [{ size: 'M', quantity: 10 }],
  averageRating: 4.5,
  reviewCount: 2,
  createdAt,
  updatedAt,
  ...overrides,
});

export const makeReview = (overrides: Partial<Review> = {}): Review => ({
  id: IDS.review,
  rating: 5,
  comment: 'Produto excelente',
  productId: IDS.product,
  customerId: IDS.customer,
  customerName: 'Maria Silva',
  createdAt,
  updatedAt,
  ...overrides,
});
