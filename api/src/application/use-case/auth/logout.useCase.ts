import { AuthRepository, LogoutData } from '@/domain/entities/auth.entity';

import { RefreshTokenProvider } from '@/domain/providers/token.provider';

export class LogoutUseCase {
  constructor(
    protected readonly authRepository: AuthRepository,
    protected readonly refreshTokenProvider: RefreshTokenProvider,
  ) {}

  // Idempotente: token inexistente ou já revogado não gera erro
  async execute({ refreshToken }: LogoutData) {
    await this.authRepository.revokeRefreshToken(
      this.refreshTokenProvider.hash(refreshToken),
    );
  }
}
