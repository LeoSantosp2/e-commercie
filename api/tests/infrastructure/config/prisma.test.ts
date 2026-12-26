import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client';
import prisma from '@/infrastructure/config/prisma';

// Nenhuma conexão real é criada: adapter e client são substituídos por dublês
jest.mock('@prisma/adapter-pg', () => ({
  PrismaPg: jest.fn(function (this: object, options: unknown) {
    Object.assign(this, { options });
  }),
}));

jest.mock('@/generated/prisma/client', () => ({
  PrismaClient: jest.fn(function (this: object, options: unknown) {
    Object.assign(this, { options });
  }),
}));

// Capturado no carregamento: o clearMocks limpa as chamadas antes de cada teste
const adapterMock = PrismaPg as unknown as jest.Mock;
const clientMock = PrismaClient as unknown as jest.Mock;
const adapterCalls = [...adapterMock.mock.calls];
const adapterInstances = [...adapterMock.mock.instances];
const clientCalls = [...clientMock.mock.calls];
const clientInstances = [...clientMock.mock.instances];

describe('prisma config', () => {
  it('should create the client with the PostgreSQL adapter and DATABASE_URL', () => {
    expect(adapterCalls).toEqual([
      [{ connectionString: process.env.DATABASE_URL }],
    ]);
    expect(clientCalls).toEqual([[{ adapter: adapterInstances[0] }]]);
    expect(prisma).toBe(clientInstances[0]);
  });
});
