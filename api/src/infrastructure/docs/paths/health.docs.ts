import { z } from 'zod';

import { registry } from '@/infrastructure/docs/openapi.registry';

const healthResponseSchema = registry.register(
  'HealthResponse',
  z.object({
    status: z.literal('ok').openapi({ example: 'ok' }),
  }),
);

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['Health'],
  summary: 'Verifica se a API está no ar',
  responses: {
    200: {
      description: 'API em funcionamento',
      content: {
        'application/json': { schema: healthResponseSchema },
      },
    },
  },
});
