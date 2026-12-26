import { z } from 'zod';

import { bearerAuth, registry } from '@/infrastructure/docs/openapi.registry';
import {
  errorResponseSchema,
  idParamSchema,
  responses,
  successMessageSchema,
} from '@/infrastructure/docs/openapi.components';

import {
  employeeSchema,
  updateEmployeeSchema,
} from '@/presentation/validations/employee.validation';

// Schemas de validação não possuem .openapi(); usa-se o .meta() do Zod. As
// regras que ficam dentro dos transforms não aparecem sozinhas na documentação
const employeeBodySchema = employeeSchema
  .extend({ email: employeeSchema.shape.email.meta({ format: 'email' }) })
  .meta({
    id: 'EmployeeBody',
    example: {
      name: 'João Souza',
      email: 'joao@empresa.com',
      password: 'senha1234',
    },
  });

const updateEmployeeBodySchema = updateEmployeeSchema.meta({
  id: 'UpdateEmployeeBody',
  description: 'Somente o nome pode ser alterado.',
  example: { name: 'João Souza' },
});

const employeeResponseSchema = registry.register(
  'Employee',
  z.object({
    id: z.uuid(),
    name: z.string().openapi({ example: 'João Souza' }),
    email: z.email().openapi({ example: 'joao@empresa.com' }),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  }),
);

const tags = ['Funcionários'];
const security = [{ [bearerAuth.name]: [] }];
const notFound = responses.notFound('Funcionário não encontrado');
const unauthorized = responses.unauthorized();
const forbidden = {
  description: 'O id da rota não é o do usuário autenticado',
  content: {
    'application/json': {
      schema: errorResponseSchema,
      example: { status: 'error', message: 'Acesso negado' },
    },
  },
};

registry.registerPath({
  method: 'get',
  path: '/users/employees',
  tags,
  summary: 'Lista todos os funcionários',
  description:
    'Indisponível em produção. Os funcionários são ordenados do mais ' +
    'recente para o mais antigo.',
  responses: {
    200: {
      description: 'Lista de funcionários',
      content: {
        'application/json': { schema: z.array(employeeResponseSchema) },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/users/employees/{id}',
  tags,
  summary: 'Busca os dados do próprio funcionário',
  description: 'Somente o próprio funcionário.',
  security,
  request: { params: idParamSchema },
  responses: {
    200: {
      description: 'Funcionário encontrado',
      content: { 'application/json': { schema: employeeResponseSchema } },
    },
    401: unauthorized,
    403: forbidden,
    404: notFound,
  },
});

registry.registerPath({
  method: 'post',
  path: '/users/employees',
  tags,
  summary: 'Cadastra um funcionário',
  description:
    'Somente funcionários. O primeiro funcionário é criado pelo seed ' +
    '(`npm run seed`).',
  security,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: employeeBodySchema } },
    },
  },
  responses: {
    201: {
      description: 'Funcionário criado',
      content: {
        'application/json': {
          schema: successMessageSchema,
          example: {
            status: 'success',
            message: 'Funcionário criado com sucesso',
          },
        },
      },
    },
    400: responses.validationError,
    401: unauthorized,
    403: responses.forbidden('Acesso permitido somente para funcionários'),
    409: {
      description: 'E-mail já cadastrado por outro usuário',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          example: { status: 'error', message: 'E-mail já cadastrado' },
        },
      },
    },
    429: responses.tooManyRequests,
  },
});

registry.registerPath({
  method: 'put',
  path: '/users/employees/{id}',
  tags,
  summary: 'Atualiza os dados do próprio funcionário',
  description: 'Somente o próprio funcionário.',
  security,
  request: {
    params: idParamSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: updateEmployeeBodySchema } },
    },
  },
  responses: {
    204: responses.noContent,
    400: responses.validationError,
    401: unauthorized,
    403: forbidden,
    404: notFound,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/users/employees/{id}',
  tags,
  summary: 'Remove a conta do próprio funcionário',
  description:
    'Somente o próprio funcionário. Se o usuário também for cliente, só o ' +
    'cadastro de funcionário é removido.',
  security,
  request: { params: idParamSchema },
  responses: {
    204: responses.noContent,
    401: unauthorized,
    403: forbidden,
    404: notFound,
  },
});
