import { Request, Response, NextFunction } from 'express';

import { AccessTokenProvider } from '@/domain/providers/token.provider';

import { UnauthorizedError } from '@/domain/errors/app.error';

export const ensureAuthenticated =
  (accessTokenProvider: AccessTokenProvider) =>
  (req: Request, res: Response, next: NextFunction) => {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedError('Token de acesso não informado');
    }

    let sub: string;

    try {
      ({ sub } = accessTokenProvider.verify(token));
    } catch {
      throw new UnauthorizedError('Token de acesso inválido ou expirado');
    }

    req.user = { id: sub };

    return next();
  };
