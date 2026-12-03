import { Request, Response, NextFunction } from 'express';
import { MulterError } from 'multer';

import { AppError } from '@/domain/errors/app.error';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      details: err.details,
    });
  }

  if (err instanceof MulterError) {
    return res.status(400).json({
      status: 'error',
      message: 'Erro no upload do arquivo',
      details: { code: err.code, field: err.field },
    });
  }

  console.error(err);

  return res.status(500).json({
    status: 'error',
    message: 'Erro interno do servidor',
  });
};
