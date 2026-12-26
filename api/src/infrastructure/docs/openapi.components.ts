import { z } from 'zod';

import { registry } from '@/infrastructure/docs/openapi.registry';

// Schemas e respostas compartilhados entre as rotas da documentação

export const successMessageSchema = registry.register(
  'SuccessMessage',
  z.object({
    status: z.literal('success'),
    message: z.string(),
  }),
);

export const errorResponseSchema = registry.register(
  'ErrorResponse',
  z.object({
    status: z.literal('error'),
    message: z.string(),
    details: z.unknown().optional(),
  }),
);

export const validationErrorSchema = registry.register(
  'ValidationErrorResponse',
  z.object({
    status: z.literal('error'),
    message: z.literal('Erro de validação'),
    details: z.array(
      z.object({
        code: z.string(),
        path: z.array(z.union([z.string(), z.number()])),
        message: z.string(),
      }),
    ),
  }),
);

export const idParamSchema = z.object({
  id: z.uuid().openapi({ description: 'Identificador do recurso' }),
});

const errorContent = (example: string) => ({
  'application/json': {
    schema: errorResponseSchema,
    example: { status: 'error', message: example },
  },
});

export const responses = {
  badRequest: (message: string) => ({
    description: 'Requisição inválida',
    content: errorContent(message),
  }),
  validationError: {
    description: 'Dados inválidos',
    content: { 'application/json': { schema: validationErrorSchema } },
  },
  unauthorized: (message = 'Token de acesso não informado') => ({
    description: 'Não autenticado',
    content: errorContent(message),
  }),
  forbidden: (message: string) => ({
    description: 'Sem permissão para acessar o recurso',
    content: errorContent(message),
  }),
  notFound: (message: string) => ({
    description: 'Recurso não encontrado',
    content: errorContent(message),
  }),
  tooManyRequests: {
    description: 'Limite de 5 tentativas a cada 20 minutos atingido',
    content: errorContent('Muitas tentativas. Tente novamente em 20 minutos'),
  },
  noContent: { description: 'Operação realizada com sucesso' },
};
