import { OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';

import env from '@/infrastructure/config/env';

import { registry } from '@/infrastructure/docs/openapi.registry';

// Gera o documento OpenAPI a partir de tudo que foi registrado no registry
export const generateOpenApiDocument = () =>
  new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: '3.0.0',
    info: {
      title: 'E-commerce API',
      version: '1.0.0',
      description: 'Documentação da API do e-commerce',
    },
    servers: [{ url: `http://localhost:${env.API_PORT}/api` }],
  });
