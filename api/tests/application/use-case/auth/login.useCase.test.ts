import { LoginUseCase } from '@/application/use-case/auth/login.useCase';
import { UnauthorizedError } from '@/domain/errors/app.error';

import { IDS, makeAuthUser } from '../../../helpers/fixtures';
import {
  makeAccessTokenProvider,
  makeAuthRepository,
  makePasswordHasher,
  makeRefreshTokenProvider,
} from '../../../helpers/mocks';

const NOW = new Date('2026-06-01T12:00:00.000Z');
const EXPIRES_IN_DAYS = 7;
const credentials = { email: 'maria@email.com', password: 'secret123' };

describe('LoginUseCase', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const setup = () => {
    const authRepository = makeAuthRepository();
    const passwordHasher = makePasswordHasher();
    const accessTokenProvider = makeAccessTokenProvider();
    const refreshTokenProvider = makeRefreshTokenProvider();
    const useCase = new LoginUseCase(
      authRepository,
      passwordHasher,
      accessTokenProvider,
      refreshTokenProvider,
      EXPIRES_IN_DAYS,
    );

    return {
      useCase,
      authRepository,
      passwordHasher,
      accessTokenProvider,
      refreshTokenProvider,
    };
  };

  it('should return the user and tokens and persist the refresh token hash', async () => {
    const mocks = setup();
    const user = makeAuthUser();
    mocks.authRepository.findUserByEmail.mockResolvedValue(user);
    mocks.passwordHasher.compare.mockResolvedValue(true);
    mocks.accessTokenProvider.sign.mockReturnValue('access-token');
    mocks.refreshTokenProvider.generate.mockReturnValue('refresh-token');
    mocks.refreshTokenProvider.hash.mockReturnValue('refresh-token-hash');

    const result = await mocks.useCase.execute(credentials);

    expect(result).toEqual({
      id: user.id,
      name: user.name,
      email: user.email,
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    expect(mocks.authRepository.findUserByEmail).toHaveBeenCalledWith(
      credentials.email,
    );
    expect(mocks.passwordHasher.compare).toHaveBeenCalledWith(
      credentials.password,
      user.passwordHash,
    );
    expect(mocks.accessTokenProvider.sign).toHaveBeenCalledWith({
      sub: IDS.user,
    });
    expect(mocks.refreshTokenProvider.hash).toHaveBeenCalledWith(
      'refresh-token',
    );
    expect(mocks.authRepository.createRefreshToken).toHaveBeenCalledWith({
      userId: IDS.user,
      tokenHash: 'refresh-token-hash',
      expiresAt: new Date('2026-06-08T12:00:00.000Z'),
    });
  });

  it('should throw UnauthorizedError when the user does not exist', async () => {
    const mocks = setup();
    mocks.authRepository.findUserByEmail.mockResolvedValue(null);

    await expect(mocks.useCase.execute(credentials)).rejects.toThrow(
      new UnauthorizedError('E-mail ou senha inválidos'),
    );
    expect(mocks.passwordHasher.compare).not.toHaveBeenCalled();
    expect(mocks.authRepository.createRefreshToken).not.toHaveBeenCalled();
  });

  it('should throw UnauthorizedError when the password is wrong', async () => {
    const mocks = setup();
    mocks.authRepository.findUserByEmail.mockResolvedValue(makeAuthUser());
    mocks.passwordHasher.compare.mockResolvedValue(false);

    await expect(mocks.useCase.execute(credentials)).rejects.toThrow(
      new UnauthorizedError('E-mail ou senha inválidos'),
    );
    expect(mocks.accessTokenProvider.sign).not.toHaveBeenCalled();
    expect(mocks.authRepository.createRefreshToken).not.toHaveBeenCalled();
  });
});
