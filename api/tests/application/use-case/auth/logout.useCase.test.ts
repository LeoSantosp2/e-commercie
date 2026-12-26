import { LogoutUseCase } from '@/application/use-case/auth/logout.useCase';

import {
  makeAuthRepository,
  makeRefreshTokenProvider,
} from '../../../helpers/mocks';

describe('LogoutUseCase', () => {
  it('should revoke the refresh token by its hash', async () => {
    const authRepository = makeAuthRepository();
    const refreshTokenProvider = makeRefreshTokenProvider();
    refreshTokenProvider.hash.mockReturnValue('token-hash');

    await new LogoutUseCase(authRepository, refreshTokenProvider).execute({
      refreshToken: 'refresh-token',
    });

    expect(refreshTokenProvider.hash).toHaveBeenCalledWith('refresh-token');
    expect(authRepository.revokeRefreshToken).toHaveBeenCalledWith(
      'token-hash',
    );
  });
});
