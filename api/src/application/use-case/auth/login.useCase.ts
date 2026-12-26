import {
  AuthRepository,
  LoginData,
  LoginResponse,
} from '@/domain/entities/auth.entity';

import { PasswordHasher } from '@/domain/providers/password.hasher';
import {
  AccessTokenProvider,
  RefreshTokenProvider,
} from '@/domain/providers/token.provider';

import { UnauthorizedError } from '@/domain/errors/app.error';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export class LoginUseCase {
  constructor(
    protected readonly authRepository: AuthRepository,
    protected readonly passwordHasher: PasswordHasher,
    protected readonly accessTokenProvider: AccessTokenProvider,
    protected readonly refreshTokenProvider: RefreshTokenProvider,
    protected readonly refreshTokenExpiresInDays: number,
  ) {}

  async execute({ email, password }: LoginData): Promise<LoginResponse> {
    const user = await this.authRepository.findUserByEmail(email);

    const isPasswordValid =
      !!user &&
      (await this.passwordHasher.compare(password, user.passwordHash));

    if (!user || !isPasswordValid) {
      throw new UnauthorizedError('E-mail ou senha inválidos');
    }

    const accessToken = this.accessTokenProvider.sign({ sub: user.id });

    const refreshToken = this.refreshTokenProvider.generate();

    await this.authRepository.createRefreshToken({
      userId: user.id,
      tokenHash: this.refreshTokenProvider.hash(refreshToken),
      expiresAt: new Date(
        Date.now() + this.refreshTokenExpiresInDays * DAY_IN_MS,
      ),
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      accessToken,
      refreshToken,
    };
  }
}
