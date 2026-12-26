import { z } from 'zod';
import {
  OpenAPIRegistry,
  extendZodWithOpenApi,
} from '@asteasolutions/zod-to-openapi';

// Adiciona o método .openapi() aos schemas do Zod
extendZodWithOpenApi(z);

// Registro central de schemas, rotas e componentes da documentação
export const registry = new OpenAPIRegistry();

export const bearerAuth = registry.registerComponent(
  'securitySchemes',
  'bearerAuth',
  {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
  },
);
