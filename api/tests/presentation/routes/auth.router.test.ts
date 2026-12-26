import request from 'supertest';

import { PrismaAuthRepository } from '@/infrastructure/repositories/prisma.auth.repository';
import { BcryptPasswordHasher } from '@/infrastructure/security/bcrypt.password.hasher';
import { CryptoRefreshTokenProvider } from '@/infrastructure/security/crypto.refresh.token.provider';
import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';
import router from '@/presentation/routes/auth.router';

import { makeRouterApp } from '../../helpers/app';
import { IDS, makeAuthUser, makeRefreshToken } from '../../helpers/fixtures';

jest.mock('@/infrastructure/repositories/prisma.auth.repository');
jest.mock('@/presentation/middlewares/rate.limit', () =>
  jest.requireActual('../../helpers/app').rateLimitMockModule(),
);

const authRepository = jest.mocked(PrismaAuthRepository.prototype);

const app = makeRouterApp(router);
const refreshTokens = new CryptoRefreshTokenProvider();
const accessTokens = new JwtAccessTokenProvider();

describe('auth router', () => {
  describe('POST /api/auth/login', () => {
    it('should log in with valid credentials and store the refresh token hash', async () => {
      const passwordHash = await new BcryptPasswordHasher().hash('secret123');
      authRepository.findUserByEmail.mockResolvedValue(
        makeAuthUser({ passwordHash }),
      );

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: ' Maria@Email.com ', password: 'secret123' });

      expect(response.status).toBe(200);
      expect(response.headers['x-rate-limit']).toBe('login');
      expect(response.body).toEqual({
        id: IDS.user,
        name: 'Maria Silva',
        email: 'maria@email.com',
        accessToken: expect.any(String),
        refreshToken: expect.stringMatching(/^[0-9a-f]{128}$/),
      });
      expect(authRepository.findUserByEmail).toHaveBeenCalledWith(
        'maria@email.com',
      );
      expect(accessTokens.verify(response.body.accessToken)).toEqual({
        sub: IDS.user,
      });
      expect(authRepository.createRefreshToken).toHaveBeenCalledWith({
        userId: IDS.user,
        tokenHash: refreshTokens.hash(response.body.refreshToken),
        expiresAt: expect.any(Date),
      });
    });

    it('should answer 401 for a wrong password', async () => {
      const passwordHash = await new BcryptPasswordHasher().hash('secret123');
      authRepository.findUserByEmail.mockResolvedValue(
        makeAuthUser({ passwordHash }),
      );

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'maria@email.com', password: 'wrong-password' });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('E-mail ou senha inválidos');
      expect(authRepository.createRefreshToken).not.toHaveBeenCalled();
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'maria' });

      expect(response.status).toBe(400);
      expect(authRepository.findUserByEmail).not.toHaveBeenCalled();
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should rotate the refresh token', async () => {
      authRepository.findRefreshTokenByHash.mockResolvedValue(
        makeRefreshToken(),
      );
      authRepository.rotateRefreshToken.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'current-token' });

      expect(response.status).toBe(200);
      expect(response.headers['x-rate-limit']).toBeUndefined();
      expect(response.body).toEqual({
        accessToken: expect.any(String),
        refreshToken: expect.stringMatching(/^[0-9a-f]{128}$/),
      });
      expect(authRepository.findRefreshTokenByHash).toHaveBeenCalledWith(
        refreshTokens.hash('current-token'),
      );
    });

    it('should answer 401 for an unknown token', async () => {
      authRepository.findRefreshTokenByHash.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'unknown' });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Refresh token inválido');
    });

    it('should answer 400 without a token', async () => {
      const response = await request(app).post('/api/auth/refresh').send({});

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should revoke the refresh token', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .send({ refreshToken: 'current-token' });

      expect(response.status).toBe(204);
      expect(authRepository.revokeRefreshToken).toHaveBeenCalledWith(
        refreshTokens.hash('current-token'),
      );
    });

    it('should answer 400 without a token', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .send({ refreshToken: ' ' });

      expect(response.status).toBe(400);
      expect(authRepository.revokeRefreshToken).not.toHaveBeenCalled();
    });
  });
});
