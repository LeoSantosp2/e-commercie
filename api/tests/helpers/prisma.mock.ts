// Dublê do PrismaClient usado nos testes dos repositórios. Nenhuma chamada
// chega ao banco: cada método de cada model é um jest.fn().
//
// Uso:
//   jest.mock('@/infrastructure/config/prisma', () =>
//     require('../../helpers/prisma.mock').prismaMockModule(),
//   );
//   import prismaClient from '@/infrastructure/config/prisma';
//   const prisma = asPrismaMock(prismaClient);

const MODELS = [
  'user',
  'customer',
  'employee',
  'address',
  'category',
  'product',
  'image',
  'stock',
  'review',
  'refreshToken',
] as const;

const METHODS = [
  'findMany',
  'findFirst',
  'findUnique',
  'findUniqueOrThrow',
  'create',
  'createMany',
  'update',
  'updateMany',
  'delete',
  'count',
  'groupBy',
] as const;

type Model = (typeof MODELS)[number];
type Method = (typeof METHODS)[number];

export type PrismaMock = Record<Model, Record<Method, jest.Mock>> & {
  $transaction: jest.Mock;
  $queryRaw: jest.Mock;
};

export const createPrismaMock = (): PrismaMock => {
  const mock = {
    $transaction: jest.fn(),
    $queryRaw: jest.fn(),
  } as unknown as PrismaMock;

  for (const model of MODELS) {
    mock[model] = Object.fromEntries(
      METHODS.map((method) => [method, jest.fn()]),
    ) as Record<Method, jest.Mock>;
  }

  return mock;
};

// Simula o $transaction do Prisma: na forma interativa executa o callback com
// o próprio mock como "tx"; na forma em lote resolve todas as operações.
// Chame no beforeEach, pois a configuração do Jest limpa os mocks entre testes.
export const mockTransactions = (prisma: PrismaMock) => {
  prisma.$transaction.mockImplementation((arg: unknown) =>
    typeof arg === 'function' ? arg(prisma) : Promise.all(arg as unknown[]),
  );
};

export const prismaMockModule = () => ({
  __esModule: true,
  default: createPrismaMock(),
});

export const asPrismaMock = (client: unknown) => client as PrismaMock;
