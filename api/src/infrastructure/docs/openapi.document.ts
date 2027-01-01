import { OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';

import env from '@/infrastructure/config/env';

import { registry } from '@/infrastructure/docs/openapi.registry';

// Cada arquivo registra suas rotas no registry ao ser importado
import '@/infrastructure/docs/paths/health.docs';
import '@/infrastructure/docs/paths/category.docs';
import '@/infrastructure/docs/paths/product.docs';
import '@/infrastructure/docs/paths/image.docs';
import '@/infrastructure/docs/paths/review.docs';
import '@/infrastructure/docs/paths/customer.docs';
import '@/infrastructure/docs/paths/address.docs';
import '@/infrastructure/docs/paths/employee.docs';
import '@/infrastructure/docs/paths/auth.docs';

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
