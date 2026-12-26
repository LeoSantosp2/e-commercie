import { Request, Response, NextFunction } from 'express';

import env from '@/infrastructure/config/env';

import { NotFoundError } from '@/domain/errors/app.error';

// Disponibiliza a rota somente nos ambientes de desenvolvimento e testes
export const ensureNonProduction = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (env.NODE_ENV === 'production') {
    throw new NotFoundError('Rota não encontrada');
  }

  return next();
};
