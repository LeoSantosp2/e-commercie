import { AddressRepository } from '@/domain/entities/address.entity';
import { AuthRepository } from '@/domain/entities/auth.entity';
import { CategoryRepository } from '@/domain/entities/category.entity';
import { CustomerRepository } from '@/domain/entities/customer.entity';
import { EmployeeRepository } from '@/domain/entities/employee.entity';
import { ImageRepository, ImageStorage } from '@/domain/entities/image.entity';
import { ProductRepository } from '@/domain/entities/product.entity';
import { ReviewRepository } from '@/domain/entities/review.entity';
import { PasswordHasher } from '@/domain/providers/password.hasher';
import {
  AccessTokenProvider,
  RefreshTokenProvider,
} from '@/domain/providers/token.provider';

// Fábricas de dublês para as interfaces do domínio. Cada chamada devolve
// mocks novos, então nenhum estado vaza entre os testes.

export const makeAddressRepository = (): jest.Mocked<AddressRepository> => ({
  listAll: jest.fn(),
  listOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
});

export const makeAuthRepository = (): jest.Mocked<AuthRepository> => ({
  findUserByEmail: jest.fn(),
  createRefreshToken: jest.fn(),
  findRefreshTokenByHash: jest.fn(),
  rotateRefreshToken: jest.fn(),
  revokeRefreshToken: jest.fn(),
  revokeAllRefreshTokensByUser: jest.fn(),
});

export const makeCategoryRepository = (): jest.Mocked<CategoryRepository> => ({
  listAll: jest.fn(),
  listOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  hasProducts: jest.fn(),
});

export const makeCustomerRepository = (): jest.Mocked<CustomerRepository> => ({
  listAll: jest.fn(),
  listOne: jest.fn(),
  existsById: jest.fn(),
  existsByEmail: jest.fn(),
  existsByCpf: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
});

export const makeEmployeeRepository = (): jest.Mocked<EmployeeRepository> => ({
  listAll: jest.fn(),
  listOne: jest.fn(),
  existsById: jest.fn(),
  existsByEmail: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
});

export const makeImageRepository = (): jest.Mocked<ImageRepository> => ({
  listByProduct: jest.fn(),
  listOne: jest.fn(),
  createMany: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
});

export const makeImageStorage = (): jest.Mocked<ImageStorage> => ({
  delete: jest.fn(),
});

export const makeProductRepository = (): jest.Mocked<ProductRepository> => ({
  listAll: jest.fn(),
  listOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
});

export const makeReviewRepository = (): jest.Mocked<ReviewRepository> => ({
  listByProduct: jest.fn(),
  listOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
});

export const makePasswordHasher = (): jest.Mocked<PasswordHasher> => ({
  hash: jest.fn(),
  compare: jest.fn(),
});

export const makeAccessTokenProvider =
  (): jest.Mocked<AccessTokenProvider> => ({
    sign: jest.fn(),
    verify: jest.fn(),
  });

export const makeRefreshTokenProvider =
  (): jest.Mocked<RefreshTokenProvider> => ({
    generate: jest.fn(),
    hash: jest.fn(),
  });
