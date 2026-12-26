import {
  AuthRepository,
  RefreshData,
  RefreshResponse,
} from '@/domain/entities/auth.entity';

import {
  AccessTokenProvider,
  RefreshTokenProvider,
} from '@/domain/providers/token.provider';

import { UnauthorizedError } from '@/domain/errors/app.error';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export class RefreshUseCase {
  constructor(
    protected readonly authRepository: AuthRepository,
    protected readonly accessTokenProvider: AccessTokenProvider,
    protected readonly refreshTokenProvider: RefreshTokenProvider,
    protected readonly refreshTokenExpiresInDays: number,
  ) {}

  async execute({ refreshToken }: RefreshData): Promise<RefreshResponse> {
    const storedToken = await this.authRepository.findRefreshTokenByHash(
      this.refreshTokenProvider.hash(refreshToken),
    );

    if (!storedToken) {
      throw new UnauthorizedError('Refresh token inválido');
    }

    // Reuso de um token já revogado indica possível roubo: revoga todas as sessões do usuário
    if (storedToken.revokedAt) {
      await this.authRepository.revokeAllRefreshTokensByUser(
        storedToken.userId,
      );

      throw new UnauthorizedError('Refresh token inválido');
    }

    if (storedToken.expiresAt <= new Date()) {
      throw new UnauthorizedError('Refresh token expirado');
    }

    const newRefreshToken = this.refreshTokenProvider.generate();

    const rotated = await this.authRepository.rotateRefreshToken(
      storedToken.id,
      {
        userId: storedToken.userId,
        tokenHash: this.refreshTokenProvider.hash(newRefreshToken),
        expiresAt: new Date(
          Date.now() + this.refreshTokenExpiresInDays * DAY_IN_MS,
        ),
      },
    );

    if (!rotated) {
      await this.authRepository.revokeAllRefreshTokensByUser(
        storedToken.userId,
      );

      throw new UnauthorizedError('Refresh token inválido');
    }

    const accessToken = this.accessTokenProvider.sign({
      sub: storedToken.userId,
    });

    return { accessToken, refreshToken: newRefreshToken };
  }
}
