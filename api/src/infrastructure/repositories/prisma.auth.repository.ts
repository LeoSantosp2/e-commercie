import prisma from '../config/prisma';

import {
  AuthRepository,
  CreateRefreshTokenData,
} from '@/domain/entities/auth.entity';

export class PrismaAuthRepository implements AuthRepository {
  async findUserByEmail(email: string) {
    return await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, passwordHash: true },
    });
  }

  async createRefreshToken({
    userId,
    tokenHash,
    expiresAt,
  }: CreateRefreshTokenData) {
    await prisma.refreshToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  }

  async findRefreshTokenByHash(tokenHash: string) {
    return await prisma.refreshToken.findUnique({ where: { tokenHash } });
  }

  async rotateRefreshToken(
    currentTokenId: string,
    { userId, tokenHash, expiresAt }: CreateRefreshTokenData,
  ) {
    return await prisma.$transaction(async (tx) => {
      // O filtro por revokedAt evita que duas requisições simultâneas usem o mesmo token
      const { count } = await tx.refreshToken.updateMany({
        where: { id: currentTokenId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      if (count === 0) return false;

      await tx.refreshToken.create({
        data: { userId, tokenHash, expiresAt },
      });

      return true;
    });
  }

  async revokeRefreshToken(tokenHash: string) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllRefreshTokensByUser(userId: string) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
