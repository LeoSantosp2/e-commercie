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
}
