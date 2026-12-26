import { RefreshUseCase } from '@/application/use-case/auth/refresh.useCase';
import { UnauthorizedError } from '@/domain/errors/app.error';

import { IDS, makeRefreshToken } from '../../../helpers/fixtures';
import {
  makeAccessTokenProvider,
  makeAuthRepository,
  makeRefreshTokenProvider,
} from '../../../helpers/mocks';

const NOW = new Date('2026-06-01T12:00:00.000Z');
const EXPIRES_IN_DAYS = 7;
const input = { refreshToken: 'current-token' };

describe('RefreshUseCase', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const setup = () => {
    const authRepository = makeAuthRepository();
    const accessTokenProvider = makeAccessTokenProvider();
    const refreshTokenProvider = makeRefreshTokenProvider();
    const useCase = new RefreshUseCase(
      authRepository,
      accessTokenProvider,
      refreshTokenProvider,
      EXPIRES_IN_DAYS,
    );

    refreshTokenProvider.hash.mockImplementation((token) => `hash:${token}`);

    return {
      useCase,
      authRepository,
      accessTokenProvider,
      refreshTokenProvider,
    };
  };

  const validToken = () =>
    makeRefreshToken({ expiresAt: new Date('2026-06-02T12:00:00.000Z') });

  it('should rotate the refresh token and return new tokens', async () => {
    const mocks = setup();
    mocks.authRepository.findRefreshTokenByHash.mockResolvedValue(validToken());
    mocks.authRepository.rotateRefreshToken.mockResolvedValue(true);
    mocks.refreshTokenProvider.generate.mockReturnValue('new-token');
    mocks.accessTokenProvider.sign.mockReturnValue('access-token');

    const result = await mocks.useCase.execute(input);

    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'new-token',
    });
    expect(mocks.authRepository.findRefreshTokenByHash).toHaveBeenCalledWith(
      'hash:current-token',
    );
    expect(mocks.authRepository.rotateRefreshToken).toHaveBeenCalledWith(
      IDS.refreshToken,
      {
        userId: IDS.user,
        tokenHash: 'hash:new-token',
        expiresAt: new Date('2026-06-08T12:00:00.000Z'),
      },
    );
    expect(mocks.accessTokenProvider.sign).toHaveBeenCalledWith({
      sub: IDS.user,
    });
    expect(
      mocks.authRepository.revokeAllRefreshTokensByUser,
    ).not.toHaveBeenCalled();
  });

  it('should throw UnauthorizedError when the token does not exist', async () => {
    const mocks = setup();
    mocks.authRepository.findRefreshTokenByHash.mockResolvedValue(null);

    await expect(mocks.useCase.execute(input)).rejects.toThrow(
      new UnauthorizedError('Refresh token inválido'),
    );
    expect(mocks.authRepository.rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('should revoke every session of the user when a revoked token is reused', async () => {
    const mocks = setup();
    mocks.authRepository.findRefreshTokenByHash.mockResolvedValue(
      makeRefreshToken({ revokedAt: new Date('2026-05-30T00:00:00.000Z') }),
    );

    await expect(mocks.useCase.execute(input)).rejects.toThrow(
      new UnauthorizedError('Refresh token inválido'),
    );
    expect(
      mocks.authRepository.revokeAllRefreshTokensByUser,
    ).toHaveBeenCalledWith(IDS.user);
    expect(mocks.authRepository.rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('should throw UnauthorizedError when the token is expired', async () => {
    const mocks = setup();
    mocks.authRepository.findRefreshTokenByHash.mockResolvedValue(
      makeRefreshToken({ expiresAt: NOW }),
    );

    await expect(mocks.useCase.execute(input)).rejects.toThrow(
      new UnauthorizedError('Refresh token expirado'),
    );
    expect(mocks.authRepository.rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('should revoke every session of the user when the rotation loses a race', async () => {
    const mocks = setup();
    mocks.authRepository.findRefreshTokenByHash.mockResolvedValue(validToken());
    mocks.authRepository.rotateRefreshToken.mockResolvedValue(false);
    mocks.refreshTokenProvider.generate.mockReturnValue('new-token');

    await expect(mocks.useCase.execute(input)).rejects.toThrow(
      new UnauthorizedError('Refresh token inválido'),
    );
    expect(
      mocks.authRepository.revokeAllRefreshTokensByUser,
    ).toHaveBeenCalledWith(IDS.user);
    expect(mocks.accessTokenProvider.sign).not.toHaveBeenCalled();
  });
});
