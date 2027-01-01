import { z } from 'zod';

import { bearerAuth, registry } from '@/infrastructure/docs/openapi.registry';
import {
  errorResponseSchema,
  idParamSchema,
  responses,
  successMessageSchema,
} from '@/infrastructure/docs/openapi.components';

import {
  customerSchema,
  updateCustomerSchema,
} from '@/presentation/validations/customer.validation';

// Schemas de validação não possuem .openapi(); usa-se o .meta() do Zod. As
// regras que ficam dentro dos transforms não aparecem sozinhas na documentação
const { shape } = customerSchema;

const fields = {
  email: shape.email.meta({ format: 'email' }),
  cpf: shape.cpf.meta({
    description:
      'Somente os 11 dígitos são considerados; a pontuação é ignorada',
  }),
  phoneNumber: shape.phoneNumber.meta({
    description:
      'Com DDD, 10 ou 11 dígitos; a pontuação é ignorada (salvo só com dígitos)',
  }),
  dateOfBirth: shape.dateOfBirth.meta({ description: 'Formato AAAA-MM-DD' }),
};

const customerExample = {
  name: 'Maria Silva',
  cpf: '123.456.789-09',
  phoneNumber: '(11) 98765-4321',
  dateOfBirth: '1990-05-20',
};

const customerBodySchema = customerSchema.extend(fields).meta({
  id: 'CustomerBody',
  example: {
    ...customerExample,
    email: 'maria@email.com',
    password: 'senha1234',
  },
});

const updateCustomerBodySchema = updateCustomerSchema
  .extend({
    cpf: fields.cpf,
    phoneNumber: fields.phoneNumber,
    dateOfBirth: fields.dateOfBirth,
  })
  .meta({
    id: 'UpdateCustomerBody',
    description:
      'O e-mail e a senha não podem ser alterados. Os campos opcionais não ' +
      'enviados são apagados.',
    example: customerExample,
  });

export const addressResponseSchema = registry.register(
  'Address',
  z.object({
    id: z.uuid(),
    address: z.string().nullable().openapi({ example: 'Rua das Flores' }),
    number: z.number().int().nullable().openapi({ example: 123 }),
    complement: z.string().nullable().openapi({ example: 'Apto 45' }),
    neighborhood: z.string().nullable().openapi({ example: 'Centro' }),
    zipCode: z.string().nullable().openapi({ example: '01001000' }),
    city: z.string().nullable().openapi({ example: 'São Paulo' }),
    state: z.string().nullable().openapi({ example: 'SP' }),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  }),
);

const customerResponseSchema = registry.register(
  'Customer',
  z.object({
    id: z.uuid(),
    name: z.string().openapi({ example: 'Maria Silva' }),
    email: z.email().openapi({ example: 'maria@email.com' }),
    cpf: z.string().nullable().openapi({ example: '12345678909' }),
    phoneNumber: z.string().nullable().openapi({ example: '11987654321' }),
    dateOfBirth: z.iso.datetime().nullable().openapi({
      example: '1990-05-20T00:00:00.000Z',
    }),
    addresses: z.array(addressResponseSchema),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  }),
);

const tags = ['Clientes'];
const security = [{ [bearerAuth.name]: [] }];
const notFound = responses.notFound('Cliente não encontrado');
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
const cpfConflict = {
  description: 'CPF já cadastrado',
  content: {
    'application/json': {
      schema: errorResponseSchema,
      example: { status: 'error', message: 'CPF já cadastrado' },
    },
  },
};

registry.registerPath({
  method: 'get',
  path: '/users/customers',
  tags,
  summary: 'Lista todos os clientes',
  description:
    'Indisponível em produção. Os clientes são ordenados do mais recente ' +
    'para o mais antigo.',
  responses: {
    200: {
      description: 'Lista de clientes',
      content: {
        'application/json': { schema: z.array(customerResponseSchema) },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/users/customers/{id}',
  tags,
  summary: 'Busca os dados do próprio cliente',
  description: 'Somente o próprio cliente.',
  security,
  request: { params: idParamSchema },
  responses: {
    200: {
      description: 'Cliente encontrado',
      content: { 'application/json': { schema: customerResponseSchema } },
    },
    401: unauthorized,
    403: forbidden,
    404: notFound,
  },
});

registry.registerPath({
  method: 'post',
  path: '/users/customers',
  tags,
  summary: 'Cadastra um cliente',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: customerBodySchema } },
    },
  },
  responses: {
    201: {
      description: 'Cliente criado',
      content: {
        'application/json': {
          schema: successMessageSchema,
          example: { status: 'success', message: 'Cliente criado com sucesso' },
        },
      },
    },
    400: responses.validationError,
    409: {
      description: 'E-mail ou CPF já cadastrado',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          examples: {
            email: {
              value: { status: 'error', message: 'E-mail já cadastrado' },
            },
            cpf: { value: { status: 'error', message: 'CPF já cadastrado' } },
          },
        },
      },
    },
    429: responses.tooManyRequests,
  },
});

registry.registerPath({
  method: 'put',
  path: '/users/customers/{id}',
  tags,
  summary: 'Atualiza os dados do próprio cliente',
  description: 'Somente o próprio cliente.',
  security,
  request: {
    params: idParamSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: updateCustomerBodySchema } },
    },
  },
  responses: {
    204: responses.noContent,
    400: responses.validationError,
    401: unauthorized,
    403: forbidden,
    404: notFound,
    409: cpfConflict,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/users/customers/{id}',
  tags,
  summary: 'Remove a conta do próprio cliente',
  description:
    'Somente o próprio cliente. Remove também os endereços e as avaliações; ' +
    'se o usuário também for funcionário, só o cadastro de cliente é removido.',
  security,
  request: { params: idParamSchema },
  responses: {
    204: responses.noContent,
    401: unauthorized,
    403: forbidden,
    404: notFound,
  },
});
