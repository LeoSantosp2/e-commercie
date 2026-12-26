import { Router } from 'express';

import env from '@/infrastructure/config/env';

import { PrismaAuthRepository } from '@/infrastructure/repositories/prisma.auth.repository';

import { LoginUseCase } from '@/application/use-case/auth/login.useCase';
import { RefreshUseCase } from '@/application/use-case/auth/refresh.useCase';
import { LogoutUseCase } from '@/application/use-case/auth/logout.useCase';

import { BcryptPasswordHasher } from '@/infrastructure/security/bcrypt.password.hasher';
import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';
import { CryptoRefreshTokenProvider } from '@/infrastructure/security/crypto.refresh.token.provider';

import { AuthController } from '@/presentation/controllers/auth.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';
import { loginRateLimit } from '@/presentation/middlewares/rate.limit';

import {
  loginSchema,
  refreshSchema,
  logoutSchema,
} from '@/presentation/validations/auth.validation';

const authRepository = new PrismaAuthRepository();
const passwordHasher = new BcryptPasswordHasher();
const accessTokenProvider = new JwtAccessTokenProvider();
const refreshTokenProvider = new CryptoRefreshTokenProvider();

const loginUseCase = new LoginUseCase(
  authRepository,
  passwordHasher,
  accessTokenProvider,
  refreshTokenProvider,
  env.REFRESH_TOKEN_EXPIRES_IN_DAYS,
);

const refreshUseCase = new RefreshUseCase(
  authRepository,
  accessTokenProvider,
  refreshTokenProvider,
  env.REFRESH_TOKEN_EXPIRES_IN_DAYS,
);

const logoutUseCase = new LogoutUseCase(authRepository, refreshTokenProvider);

const authController = new AuthController(
  loginUseCase,
  refreshUseCase,
  logoutUseCase,
);

const router = Router();

router.post(
  '/auth/login',
  loginRateLimit,
  validateBody(loginSchema),
  authController.LOGIN,
);
router.post(
  '/auth/refresh',
  validateBody(refreshSchema),
  authController.REFRESH,
);
router.post('/auth/logout', validateBody(logoutSchema), authController.LOGOUT);

export default router;
