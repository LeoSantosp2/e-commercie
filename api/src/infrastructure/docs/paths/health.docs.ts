import { z } from 'zod';

import { registry } from '@/infrastructure/docs/openapi.registry';

const healthResponseSchema = registry.register(
  'HealthResponse',
  z.object({
    status: z.literal('ok').openapi({ example: 'ok' }),
    database: z.enum(['connected', 'disconnected']).openapi({
      description: 'Situação da conexão com o banco de dados',
      example: 'connected',
    }),
  }),
);

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['Health'],
  summary: 'Verifica se a API está no ar e se o banco está conectado',
  responses: {
    200: {
      description:
        'API em funcionamento, mesmo que o banco esteja desconectado',
      content: {
        'application/json': { schema: healthResponseSchema },
      },
    },
  },
});
