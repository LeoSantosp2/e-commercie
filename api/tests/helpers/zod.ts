import { ZodType } from 'zod';

// Devolve as mensagens de erro de um parse inválido, indexadas pelo campo
export const issuesOf = (schema: ZodType, input: unknown) => {
  const result = schema.safeParse(input);

  if (result.success) {
    throw new Error('Esperava um erro de validação, mas o parse passou');
  }

  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path.join('.'), issue.message]),
  );
};
