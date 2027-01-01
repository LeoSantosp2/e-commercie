import { z } from 'zod';

import { bearerAuth, registry } from '@/infrastructure/docs/openapi.registry';
import {
  errorResponseSchema,
  idParamSchema,
  responses,
  successMessageSchema,
} from '@/infrastructure/docs/openapi.components';

import { imageSchema } from '@/presentation/validations/image.validation';

// Schemas de validação não possuem .openapi(); usa-se o .meta() do Zod
const imageBodySchema = imageSchema.meta({
  id: 'ImageBody',
  example: { position: 0, isPrimary: true },
});

const imageResponseSchema = registry.register(
  'Image',
  z
    .object({
      id: z.uuid(),
      storageKey: z.string().openapi({
        description: 'Nome do arquivo, disponível em /uploads/{storageKey}',
      }),
      position: z.number().int(),
      isPrimary: z.boolean(),
      productId: z.uuid(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .openapi({
      example: {
        id: '7d4c3b2a-1e0f-4a9b-8c7d-6e5f4a3b2c1d',
        storageKey: '0f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a.webp',
        position: 0,
        isPrimary: true,
        productId: '9b2e7c41-5d3a-4f6b-8e1c-2a3b4c5d6e7f',
        createdAt: '2026-01-01T12:00:00.000Z',
        updatedAt: '2026-01-01T12:00:00.000Z',
      },
    }),
);

const imageUploadSchema = z.object({
  images: z
    .array(z.string().openapi({ type: 'string', format: 'binary' }))
    .min(1)
    .max(10)
    .openapi({
      description: 'De 1 a 10 imagens JPEG, PNG ou WebP de até 5MB cada',
    }),
});

export const productIdParamSchema = z.object({
  productId: z.uuid().openapi({ description: 'Identificador do produto' }),
});

const tags = ['Imagens'];
const security = [{ [bearerAuth.name]: [] }];
const productNotFound = responses.notFound('Produto não encontrado');
const imageNotFound = responses.notFound('Imagem não encontrada');
const unauthorized = responses.unauthorized();
const employeeOnly = responses.forbidden(
  'Acesso permitido somente para funcionários',
);
const errorExample = (message: string, details?: unknown) => ({
  value: { status: 'error', message, ...(details ? { details } : {}) },
});

registry.registerPath({
  method: 'get',
  path: '/products/{productId}/images',
  tags,
  summary: 'Lista as imagens de um produto',
  description: 'As imagens são ordenadas pela posição.',
  request: { params: productIdParamSchema },
  responses: {
    200: {
      description: 'Imagens do produto',
      content: {
        'application/json': { schema: z.array(imageResponseSchema) },
      },
    },
    404: productNotFound,
  },
});

registry.registerPath({
  method: 'post',
  path: '/products/{productId}/images',
  tags,
  summary: 'Envia imagens para um produto',
  description:
    'Somente funcionários. As imagens entram no fim da lista; se o produto ' +
    'ainda não tiver imagens, a primeira enviada vira a principal.',
  security,
  request: {
    params: productIdParamSchema,
    body: {
      required: true,
      content: { 'multipart/form-data': { schema: imageUploadSchema } },
    },
  },
  responses: {
    201: {
      description: 'Imagens enviadas',
      content: {
        'application/json': {
          schema: successMessageSchema,
          example: {
            status: 'success',
            message: 'Imagens enviadas com sucesso',
          },
        },
      },
    },
    400: {
      description: 'Nenhuma imagem, formato inválido ou limite excedido',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          examples: {
            semImagens: errorExample('Envie ao menos uma imagem'),
            formatoInvalido: errorExample(
              'Formato de imagem inválido. Use JPEG, PNG ou WebP',
            ),
            arquivoGrande: errorExample('Erro no upload do arquivo', {
              code: 'LIMIT_FILE_SIZE',
              field: 'images',
            }),
            muitosArquivos: errorExample('Erro no upload do arquivo', {
              code: 'LIMIT_UNEXPECTED_FILE',
              field: 'images',
            }),
          },
        },
      },
    },
    401: unauthorized,
    403: employeeOnly,
    404: productNotFound,
  },
});

registry.registerPath({
  method: 'put',
  path: '/images/{id}',
  tags,
  summary: 'Atualiza a posição e a imagem principal',
  description:
    'Somente funcionários. Mudar a posição reordena as demais imagens do ' +
    'produto. Marcar como principal desmarca a anterior; para deixar de ser ' +
    'principal, defina outra imagem como principal.',
  security,
  request: {
    params: idParamSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: imageBodySchema } },
    },
  },
  responses: {
    204: responses.noContent,
    400: {
      description: 'Dados inválidos ou troca de imagem principal não permitida',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          examples: {
            validacao: errorExample('Erro de validação', [
              {
                code: 'too_small',
                path: ['position'],
                message: 'A posição não pode ser negativa',
              },
            ]),
            imagemPrincipal: errorExample(
              'Para trocar a imagem principal, defina outra imagem como principal',
            ),
          },
        },
      },
    },
    401: unauthorized,
    403: employeeOnly,
    404: imageNotFound,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/images/{id}',
  tags,
  summary: 'Remove uma imagem',
  description:
    'Somente funcionários. Remove também o arquivo; se for a imagem ' +
    'principal, a próxima na ordem passa a ser a principal.',
  security,
  request: { params: idParamSchema },
  responses: {
    204: responses.noContent,
    401: unauthorized,
    403: employeeOnly,
    404: imageNotFound,
  },
});
