import prismaClient from '@/infrastructure/config/prisma';
import { PrismaAuthRepository } from '@/infrastructure/repositories/prisma.auth.repository';

import { IDS, makeAuthUser, makeRefreshToken } from '../../helpers/fixtures';
import { asPrismaMock, mockTransactions } from '../../helpers/prisma.mock';

jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('../../helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

const NOW = new Date('2026-06-01T12:00:00.000Z');
const newToken = {
  userId: IDS.user,
  tokenHash: 'new-hash',
  expiresAt: new Date('2026-06-08T12:00:00.000Z'),
};

describe('PrismaAuthRepository', () => {
  const repository = new PrismaAuthRepository();

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    mockTransactions(prisma);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('findUserByEmail should select only the login fields', async () => {
    const user = makeAuthUser();
    prisma.user.findUnique.mockResolvedValue(user);

    await expect(repository.findUserByEmail(user.email)).resolves.toBe(user);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: user.email },
      select: { id: true, name: true, email: true, passwordHash: true },
    });
  });

  it('createRefreshToken should insert the token', async () => {
    await repository.createRefreshToken(newToken);

    expect(prisma.refreshToken.create).toHaveBeenCalledWith({
      data: newToken,
    });
  });

  it('findRefreshTokenByHash should find the token by hash', async () => {
    const token = makeRefreshToken();
    prisma.refreshToken.findUnique.mockResolvedValue(token);

    await expect(repository.findRefreshTokenByHash('hash')).resolves.toBe(
      token,
    );
    expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith({
      where: { tokenHash: 'hash' },
    });
  });

  describe('rotateRefreshToken', () => {
    it('should revoke the current token and create the new one', async () => {
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });

      await expect(
        repository.rotateRefreshToken(IDS.refreshToken, newToken),
      ).resolves.toBe(true);
      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { id: IDS.refreshToken, revokedAt: null },
        data: { revokedAt: NOW },
      });
      expect(prisma.refreshToken.create).toHaveBeenCalledWith({
        data: newToken,
      });
    });

    it('should return false when the token was already revoked', async () => {
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        repository.rotateRefreshToken(IDS.refreshToken, newToken),
      ).resolves.toBe(false);
      expect(prisma.refreshToken.create).not.toHaveBeenCalled();
    });
  });

  it('revokeRefreshToken should revoke the active token with the hash', async () => {
    await repository.revokeRefreshToken('hash');

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { tokenHash: 'hash', revokedAt: null },
      data: { revokedAt: NOW },
    });
  });

  it('revokeAllRefreshTokensByUser should revoke every active token of the user', async () => {
    await repository.revokeAllRefreshTokensByUser(IDS.user);

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: IDS.user, revokedAt: null },
      data: { revokedAt: NOW },
    });
  });
});
