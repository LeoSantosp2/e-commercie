import { z } from 'zod';

import { bearerAuth, registry } from '@/infrastructure/docs/openapi.registry';
import {
  errorResponseSchema,
  idParamSchema,
  responses,
  successMessageSchema,
} from '@/infrastructure/docs/openapi.components';
import { productIdParamSchema } from '@/infrastructure/docs/paths/image.docs';

import { MAX_RATING, MIN_RATING } from '@/domain/entities/review.entity';

import { reviewSchema } from '@/presentation/validations/review.validation';

const reviewExample = {
  rating: 5,
  comment: 'Tecido macio e ótimo caimento',
};

// Schemas de validação não possuem .openapi(); usa-se o .meta() do Zod
const reviewBodySchema = reviewSchema.meta({
  id: 'ReviewBody',
  description: 'O comentário é opcional.',
  example: reviewExample,
});

const reviewResponseSchema = registry.register(
  'Review',
  z
    .object({
      id: z.uuid(),
      rating: z.number().int().min(MIN_RATING).max(MAX_RATING),
      comment: z.string().nullable(),
      productId: z.uuid(),
      customerId: z.uuid(),
      customerName: z.string().openapi({ description: 'Nome do autor' }),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .openapi({
      example: {
        id: '5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f',
        ...reviewExample,
        productId: '9b2e7c41-5d3a-4f6b-8e1c-2a3b4c5d6e7f',
        customerId: '2d3e4f5a-6b7c-4d8e-9f0a-1b2c3d4e5f6a',
        customerName: 'Maria Silva',
        createdAt: '2026-01-01T12:00:00.000Z',
        updatedAt: '2026-01-01T12:00:00.000Z',
      },
    }),
);

const reviewListResponseSchema = registry.register(
  'ReviewList',
  z.object({
    data: z.array(reviewResponseSchema),
    total: z.number().int().openapi({
      description: 'Total de avaliações do produto',
      example: 1,
    }),
  }),
);

const reviewListQuerySchema = z.object({
  skip: z.number().int().min(0).openapi({
    description: 'Quantidade de avaliações a pular',
    example: 0,
  }),
  limit: z.number().int().min(1).openapi({
    description: 'Quantidade máxima de avaliações retornadas',
    example: 10,
  }),
});

const tags = ['Avaliações'];
const security = [{ [bearerAuth.name]: [] }];
const productNotFound = responses.notFound('Produto não encontrado');
const reviewNotFound = responses.notFound('Avaliação não encontrada');
const unauthorized = responses.unauthorized();
const body = {
  required: true,
  content: { 'application/json': { schema: reviewBodySchema } },
};

registry.registerPath({
  method: 'get',
  path: '/products/{productId}/reviews',
  tags,
  summary: 'Lista as avaliações de um produto com paginação',
  description:
    'As avaliações são ordenadas da mais recente para a mais antiga.',
  request: { params: productIdParamSchema, query: reviewListQuerySchema },
  responses: {
    200: {
      description: 'Página de avaliações',
      content: { 'application/json': { schema: reviewListResponseSchema } },
    },
    400: responses.badRequest('skip ou limit inválido'),
    404: productNotFound,
  },
});

registry.registerPath({
  method: 'post',
  path: '/products/{productId}/reviews',
  tags,
  summary: 'Avalia um produto',
  description:
    'Somente clientes. Cada cliente pode avaliar um produto uma única vez.',
  security,
  request: { params: productIdParamSchema, body },
  responses: {
    201: {
      description: 'Avaliação criada',
      content: {
        'application/json': {
          schema: successMessageSchema,
          example: {
            status: 'success',
            message: 'Avaliação criada com sucesso',
          },
        },
      },
    },
    400: responses.validationError,
    401: unauthorized,
    403: responses.forbidden('Acesso permitido somente para clientes'),
    404: productNotFound,
    409: {
      description: 'Produto já avaliado pelo cliente',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          example: {
            status: 'error',
            message: 'Você já avaliou este produto',
          },
        },
      },
    },
  },
});

registry.registerPath({
  method: 'put',
  path: '/reviews/{id}',
  tags,
  summary: 'Atualiza uma avaliação',
  description:
    'Somente o autor. Se o comentário não for enviado, ele é apagado.',
  security,
  request: { params: idParamSchema, body },
  responses: {
    204: responses.noContent,
    400: responses.validationError,
    401: unauthorized,
    403: {
      description: 'Usuário não é cliente ou não é o autor da avaliação',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          examples: {
            naoCliente: {
              value: {
                status: 'error',
                message: 'Acesso permitido somente para clientes',
              },
            },
            naoAutor: {
              value: { status: 'error', message: 'Acesso negado' },
            },
          },
        },
      },
    },
    404: reviewNotFound,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/reviews/{id}',
  tags,
  summary: 'Remove uma avaliação',
  description: 'Somente o autor ou funcionários.',
  security,
  request: { params: idParamSchema },
  responses: {
    204: responses.noContent,
    401: unauthorized,
    403: responses.forbidden('Acesso negado'),
    404: reviewNotFound,
  },
});
