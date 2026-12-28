import {
  DATABASE_CHECK_TIMEOUT_MS,
  isDatabaseConnected,
} from '@/infrastructure/config/database.health';
import prismaClient from '@/infrastructure/config/prisma';

import { asPrismaMock } from '../../helpers/prisma.mock';

jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('../../helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

describe('isDatabaseConnected', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('should return true when the database answers', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

    await expect(isDatabaseConnected()).resolves.toBe(true);
  });

  it('should return false when the query fails', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('ECONNREFUSED'));

    await expect(isDatabaseConnected()).resolves.toBe(false);
  });

  it('should return false when the database takes too long to answer', async () => {
    jest.useFakeTimers();
    prisma.$queryRaw.mockReturnValue(new Promise(() => {}));

    const result = isDatabaseConnected();
    await jest.advanceTimersByTimeAsync(DATABASE_CHECK_TIMEOUT_MS);

    await expect(result).resolves.toBe(false);
  });
});
