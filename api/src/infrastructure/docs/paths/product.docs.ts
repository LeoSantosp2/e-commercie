import { z } from 'zod';

import { bearerAuth, registry } from '@/infrastructure/docs/openapi.registry';
import {
  errorResponseSchema,
  idParamSchema,
  responses,
  successMessageSchema,
} from '@/infrastructure/docs/openapi.components';

import { MAX_INTEGER, SIZES } from '@/domain/entities/product.entity';

import { productSchema } from '@/presentation/validations/product.validation';

const productExample = {
  name: 'Camiseta básica',
  description: 'Camiseta de algodão com gola redonda',
  price: 5990,
  categoryId: '3f1c2b9e-8a4d-4e2f-9b6a-1c2d3e4f5a6b',
  stocks: [
    { size: 'P', quantity: 10 },
    { size: 'M', quantity: 5 },
  ],
};

// Schemas de validação não possuem .openapi(); usa-se o .meta() do Zod
const productBodySchema = productSchema.meta({
  id: 'ProductBody',
  description:
    'O preço é informado em centavos. O estoque aceita no máximo um item por tamanho (P, M, G ou GG) e pode ser uma lista vazia.',
  example: productExample,
});

const stockResponseSchema = registry.register(
  'Stock',
  z.object({
    size: z.enum(SIZES).openapi({ description: 'Tamanho', example: 'P' }),
    quantity: z.number().int().min(0).openapi({
      description: 'Quantidade em estoque do tamanho',
      example: 10,
    }),
  }),
);

const productResponseSchema = registry.register(
  'Product',
  z
    .object({
      id: z.uuid(),
      name: z.string(),
      description: z.string(),
      price: z.number().int().openapi({ description: 'Preço em centavos' }),
      categoryId: z.uuid(),
      stocks: z.array(stockResponseSchema).openapi({
        description: 'Estoque por tamanho, ordenado de P a GG',
      }),
      averageRating: z.number().nullable().openapi({
        description:
          'Média das notas com uma casa decimal, ou null se não houver avaliações',
      }),
      reviewCount: z.number().int().min(0).openapi({
        description: 'Quantidade de avaliações',
      }),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .openapi({
      example: {
        id: '9b2e7c41-5d3a-4f6b-8e1c-2a3b4c5d6e7f',
        ...productExample,
        averageRating: 4.5,
        reviewCount: 2,
        createdAt: '2026-01-01T12:00:00.000Z',
        updatedAt: '2026-01-01T12:00:00.000Z',
      },
    }),
);

const productListResponseSchema = registry.register(
  'ProductList',
  z.object({
    data: z.array(productResponseSchema),
    total: z.number().int().openapi({
      description: 'Total de produtos que atendem aos filtros',
      example: 1,
    }),
  }),
);

const productListQuerySchema = z.object({
  skip: z.number().int().openapi({
    description: 'Quantidade de produtos a pular',
    example: 0,
  }),
  limit: z.number().int().openapi({
    description: 'Quantidade máxima de produtos retornados',
    example: 10,
  }),
  categoryId: z.uuid().optional().openapi({
    description: 'Filtra os produtos pela categoria',
  }),
  size: z.enum(SIZES).optional().openapi({
    description: 'Filtra os produtos com estoque disponível no tamanho',
  }),
  minPrice: z.number().int().min(0).max(MAX_INTEGER).optional().openapi({
    description:
      'Preço mínimo em centavos, inclusivo. Não pode ser maior que maxPrice',
  }),
  maxPrice: z.number().int().min(0).max(MAX_INTEGER).optional().openapi({
    description: 'Preço máximo em centavos, inclusivo',
  }),
  name: z.string().min(1).optional().openapi({
    description:
      'Busca por parte do nome, sem diferenciar maiúsculas de minúsculas nem acentos',
  }),
});

const tags = ['Produtos'];
const security = [{ [bearerAuth.name]: [] }];
const productNotFound = responses.notFound('Produto não encontrado');
const categoryNotFound = responses.notFound('Categoria não encontrada');
const unauthorized = responses.unauthorized();
const employeeOnly = responses.forbidden(
  'Acesso permitido somente para funcionários',
);
const body = {
  required: true,
  content: { 'application/json': { schema: productBodySchema } },
};

registry.registerPath({
  method: 'get',
  path: '/products',
  tags,
  summary: 'Lista os produtos com paginação',
  description:
    'Os produtos são ordenados do mais recente para o mais antigo. Os filtros são opcionais e combinados entre si.',
  request: { query: productListQuerySchema },
  responses: {
    200: {
      description: 'Página de produtos',
      content: { 'application/json': { schema: productListResponseSchema } },
    },
    400: {
      description: 'Requisição inválida',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          examples: {
            paginacao: {
              value: { status: 'error', message: 'skip ou limit inválido' },
            },
            tamanho: {
              value: {
                status: 'error',
                message: 'O tamanho deve ser P, M, G ou GG',
              },
            },
            preco: {
              value: {
                status: 'error',
                message: 'minPrice ou maxPrice inválido',
              },
            },
            faixaDePreco: {
              value: {
                status: 'error',
                message: 'minPrice não pode ser maior que maxPrice',
              },
            },
            nome: {
              value: { status: 'error', message: 'name inválido' },
            },
          },
        },
      },
    },
    404: categoryNotFound,
  },
});

registry.registerPath({
  method: 'get',
  path: '/products/{id}',
  tags,
  summary: 'Busca um produto pelo id',
  request: { params: idParamSchema },
  responses: {
    200: {
      description: 'Produto encontrado',
      content: { 'application/json': { schema: productResponseSchema } },
    },
    404: productNotFound,
  },
});

registry.registerPath({
  method: 'post',
  path: '/products',
  tags,
  summary: 'Cria um produto',
  description: 'Somente funcionários.',
  security,
  request: { body },
  responses: {
    201: {
      description: 'Produto criado',
      content: {
        'application/json': {
          schema: successMessageSchema.extend({
            id: z.uuid().openapi({
              description:
                'Id do produto criado, usado para enviar suas imagens',
            }),
          }),
          example: {
            status: 'success',
            message: 'Produto criado com sucesso',
            id: '9b2e7c41-5d3a-4f6b-8e1c-2a3b4c5d6e7f',
          },
        },
      },
    },
    400: responses.validationError,
    401: unauthorized,
    403: employeeOnly,
    404: categoryNotFound,
  },
});

registry.registerPath({
  method: 'put',
  path: '/products/{id}',
  tags,
  summary: 'Atualiza um produto',
  description:
    'Somente funcionários. O estoque é substituído: tamanhos omitidos são removidos.',
  security,
  request: { params: idParamSchema, body },
  responses: {
    204: responses.noContent,
    400: responses.validationError,
    401: unauthorized,
    403: employeeOnly,
    404: {
      description: 'Produto ou categoria não encontrados',
      content: {
        'application/json': {
          schema: errorResponseSchema,
          examples: {
            produto: {
              value: { status: 'error', message: 'Produto não encontrado' },
            },
            categoria: {
              value: { status: 'error', message: 'Categoria não encontrada' },
            },
          },
        },
      },
    },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/products/{id}',
  tags,
  summary: 'Remove um produto',
  description:
    'Somente funcionários. Remove também as avaliações, as imagens do produto e seus arquivos.',
  security,
  request: { params: idParamSchema },
  responses: {
    204: responses.noContent,
    401: unauthorized,
    403: employeeOnly,
    404: productNotFound,
  },
});
