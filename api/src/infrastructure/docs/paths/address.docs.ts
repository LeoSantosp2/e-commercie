import { z } from 'zod';

import { bearerAuth, registry } from '@/infrastructure/docs/openapi.registry';
import {
  errorResponseSchema,
  responses,
  successMessageSchema,
} from '@/infrastructure/docs/openapi.components';
import { addressResponseSchema } from '@/infrastructure/docs/paths/customer.docs';

import { addressSchema } from '@/presentation/validations/address.validation';

// Schemas de validação não possuem .openapi(); usa-se o .meta() do Zod. As
// regras que ficam dentro dos transforms não aparecem sozinhas na documentação
const addressBodySchema = addressSchema
  .extend({
    zipCode: addressSchema.shape.zipCode.meta({
      description:
        'Somente os 8 dígitos são considerados; a pontuação é ignorada',
    }),
    state: addressSchema.shape.state.meta({
      description: 'Sigla da UF com 2 letras (ex: SP)',
    }),
  })
  .meta({
    id: 'AddressBody',
    example: {
      address: 'Rua das Flores',
      number: 123,
      complement: 'Apto 45',
      neighborhood: 'Centro',
      zipCode: '01001-000',
      city: 'São Paulo',
      state: 'SP',
    },
  });

const customerIdParamSchema = z.object({
  customerId: z.uuid().openapi({ description: 'Identificador do cliente' }),
});

const addressParamsSchema = customerIdParamSchema.extend({
  addressId: z.uuid().openapi({ description: 'Identificador do endereço' }),
});

const tags = ['Endereços'];
const security = [{ [bearerAuth.name]: [] }];
const notFound = responses.notFound('Endereço não encontrado');
const unauthorized = {
  description: 'Não autenticado ou usuário não é cliente',
  content: {
    'application/json': {
      schema: errorResponseSchema,
      examples: {
        semToken: {
          value: { status: 'error', message: 'Token de acesso não informado' },
        },
        naoCliente: {
          value: {
            status: 'error',
            message: 'Acesso permitido somente para clientes',
          },
        },
      },
    },
  },
};
const forbidden = {
  description: 'O customerId da rota não é o do usuário autenticado',
  content: {
    'application/json': {
      schema: errorResponseSchema,
      example: { status: 'error', message: 'Acesso negado' },
    },
  },
};
const description = 'Somente o próprio cliente.';
const body = {
  required: true,
  content: { 'application/json': { schema: addressBodySchema } },
};

registry.registerPath({
  method: 'get',
  path: '/users/customers/{customerId}/addresses',
  tags,
  summary: 'Lista os endereços do cliente',
  description: `${description} Os endereços são ordenados do mais recente para o mais antigo.`,
  security,
  request: { params: customerIdParamSchema },
  responses: {
    200: {
      description: 'Endereços do cliente',
      content: {
        'application/json': { schema: z.array(addressResponseSchema) },
      },
    },
    401: unauthorized,
    403: forbidden,
  },
});

registry.registerPath({
  method: 'post',
  path: '/users/customers/{customerId}/addresses',
  tags,
  summary: 'Cadastra um endereço',
  description,
  security,
  request: { params: customerIdParamSchema, body },
  responses: {
    201: {
      description: 'Endereço criado',
      content: {
        'application/json': {
          schema: successMessageSchema,
          example: {
            status: 'success',
            message: 'Endereço criado com sucesso',
          },
        },
      },
    },
    400: responses.validationError,
    401: unauthorized,
    403: forbidden,
  },
});

registry.registerPath({
  method: 'put',
  path: '/users/customers/{customerId}/addresses/{addressId}',
  tags,
  summary: 'Atualiza um endereço',
  description: `${description} Se o complemento não for enviado, ele é apagado.`,
  security,
  request: { params: addressParamsSchema, body },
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
  path: '/users/customers/{customerId}/addresses/{addressId}',
  tags,
  summary: 'Remove um endereço',
  description,
  security,
  request: { params: addressParamsSchema },
  responses: {
    204: responses.noContent,
    401: unauthorized,
    403: forbidden,
    404: notFound,
  },
});
