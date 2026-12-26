import { z } from 'zod';

import { bearerAuth, registry } from '@/infrastructure/docs/openapi.registry';
import {
  idParamSchema,
  responses,
  successMessageSchema,
} from '@/infrastructure/docs/openapi.components';

import { categorySchema } from '@/presentation/validations/category.validation';

// Schemas de validação são criados antes do extendZodWithOpenApi, então não
// possuem .openapi(); o .meta() nativo do Zod é lido pela biblioteca
const categoryBodySchema = categorySchema.meta({
  id: 'CategoryBody',
  example: { name: 'Eletrônicos' },
});

const categoryResponseSchema = registry.register(
  'Category',
  z.object({
    id: z.uuid(),
    name: z.string().openapi({ example: 'Eletrônicos' }),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  }),
);

const tags = ['Categorias'];
const security = [{ [bearerAuth.name]: [] }];
const notFound = responses.notFound('Categoria não encontrada');
const unauthorized = responses.unauthorized();
const employeeOnly = responses.forbidden(
  'Acesso permitido somente para funcionários',
);
const body = {
  required: true,
  content: { 'application/json': { schema: categoryBodySchema } },
};

registry.registerPath({
  method: 'get',
  path: '/categories',
  tags,
  summary: 'Lista todas as categorias',
  responses: {
    200: {
      description: 'Lista de categorias',
      content: {
        'application/json': { schema: z.array(categoryResponseSchema) },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/categories/{id}',
  tags,
  summary: 'Busca uma categoria pelo id',
  request: { params: idParamSchema },
  responses: {
    200: {
      description: 'Categoria encontrada',
      content: { 'application/json': { schema: categoryResponseSchema } },
    },
    404: notFound,
  },
});

registry.registerPath({
  method: 'post',
  path: '/categories',
  tags,
  summary: 'Cria uma categoria',
  description: 'Somente funcionários.',
  security,
  request: { body },
  responses: {
    201: {
      description: 'Categoria criada',
      content: {
        'application/json': {
          schema: successMessageSchema,
          example: {
            status: 'success',
            message: 'Categoria criada com sucesso',
          },
        },
      },
    },
    400: responses.validationError,
    401: unauthorized,
    403: employeeOnly,
  },
});

registry.registerPath({
  method: 'put',
  path: '/categories/{id}',
  tags,
  summary: 'Atualiza uma categoria',
  description: 'Somente funcionários.',
  security,
  request: { params: idParamSchema, body },
  responses: {
    204: responses.noContent,
    400: responses.validationError,
    401: unauthorized,
    403: employeeOnly,
    404: notFound,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/categories/{id}',
  tags,
  summary: 'Remove uma categoria',
  description: 'Somente funcionários.',
  security,
  request: { params: idParamSchema },
  responses: {
    204: responses.noContent,
    400: responses.badRequest(
      'Não é possível excluir uma categoria que possui produtos vinculados',
    ),
    401: unauthorized,
    403: employeeOnly,
    404: notFound,
  },
});
