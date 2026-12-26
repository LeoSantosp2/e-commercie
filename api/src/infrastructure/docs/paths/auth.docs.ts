import { z } from 'zod';

import env from '@/infrastructure/config/env';

import { registry } from '@/infrastructure/docs/openapi.registry';
import {
  errorResponseSchema,
  responses,
} from '@/infrastructure/docs/openapi.components';

import {
  loginSchema,
  refreshSchema,
  logoutSchema,
} from '@/presentation/validations/auth.validation';

const refreshTokenExample = 'f3a9c1…e72b (128 caracteres hexadecimais)';

// Schemas de validação não possuem .openapi(); usa-se o .meta() do Zod. As
// regras que ficam dentro dos transforms não aparecem sozinhas na documentação
const loginBodySchema = loginSchema
  .extend({ email: loginSchema.shape.email.meta({ format: 'email' }) })
  .meta({
    id: 'LoginBody',
    example: { email: 'maria@email.com', password: 'senha1234' },
  });

const refreshBodySchema = refreshSchema.meta({
  id: 'RefreshTokenBody',
  example: { refreshToken: refreshTokenExample },
});

const logoutBodySchema = logoutSchema.meta({
  id: 'LogoutBody',
  example: { refreshToken: refreshTokenExample },
});

const tokensSchema = z.object({
  accessToken: z.string().openapi({
    description: `JWT enviado no header Authorization: Bearer <token>. Expira em ${env.JWT_ACCESS_EXPIRES_IN}.`,
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…',
  }),
  refreshToken: z.string().openapi({
    description: `Usado para obter novos tokens. Expira em ${env.REFRESH_TOKEN_EXPIRES_IN_DAYS} dia(s) e só pode ser usado uma vez.`,
    example: refreshTokenExample,
  }),
});

const refreshResponseSchema = registry.register('AuthTokens', tokensSchema);

const loginResponseSchema = registry.register(
  'LoginResponse',
  tokensSchema.extend({
    id: z.uuid(),
    name: z.string().openapi({ example: 'Maria Silva' }),
    email: z.email().openapi({ example: 'maria@email.com' }),
  }),
);

const tags = ['Autenticação'];

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  tags,
  summary: 'Faz login com e-mail e senha',
  description: 'Vale para clientes e funcionários.',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: loginBodySchema } },
    },
  },
  responses: {
    200: {
      description: 'Login realizado',
      content: { 'application/json': { schema: loginResponseSchema } },
    },
    400: responses.validationError,
    401: {
      description: 'Credenciais inválidas',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          example: { status: 'error', message: 'E-mail ou senha inválidos' },
        },
      },
    },
    429: responses.tooManyRequests,
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  tags,
  summary: 'Renova os tokens de acesso',
  description:
    'Devolve um novo par de tokens e invalida o refresh token enviado. ' +
    'Reutilizar um refresh token já usado encerra todas as sessões do usuário.',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: refreshBodySchema } },
    },
  },
  responses: {
    200: {
      description: 'Tokens renovados',
      content: { 'application/json': { schema: refreshResponseSchema } },
    },
    400: responses.validationError,
    401: {
      description: 'Refresh token inválido, já utilizado ou expirado',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          examples: {
            invalido: {
              value: { status: 'error', message: 'Refresh token inválido' },
            },
            expirado: {
              value: { status: 'error', message: 'Refresh token expirado' },
            },
          },
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  tags,
  summary: 'Encerra a sessão',
  description:
    'Invalida o refresh token enviado. Responde 204 mesmo se o token não ' +
    'existir ou já tiver sido invalidado. O access token continua válido ' +
    'até expirar.',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: logoutBodySchema } },
    },
  },
  responses: {
    204: { description: 'Sessão encerrada' },
    400: responses.validationError,
  },
});
