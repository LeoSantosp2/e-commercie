import { Request, Response, NextFunction } from 'express';

import { ForbiddenError, UnauthorizedError } from '@/domain/errors/app.error';

// Permite o acesso somente quando o id da rota é o do próprio usuário autenticado
export const ensureOwner =
  (param = 'id') =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new UnauthorizedError('Usuário não autenticado');
    }

    if (req.params[param] !== req.user.id) {
      throw new ForbiddenError('Acesso negado');
    }

    return next();
  };
