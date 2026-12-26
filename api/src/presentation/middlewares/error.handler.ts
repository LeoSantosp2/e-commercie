import { Request, Response, NextFunction } from 'express';
import { MulterError } from 'multer';

import { AppError } from '@/domain/errors/app.error';

const isBodyParserError = (err: Error, type: string) =>
  'type' in err && err.type === type;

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

  // Erros lançados pelo body-parser (express.json e express.urlencoded)
  if (isBodyParserError(err, 'entity.parse.failed')) {
    return res.status(400).json({
      status: 'error',
      message: 'JSON malformatado',
    });
  }

  if (isBodyParserError(err, 'entity.too.large')) {
    return res.status(413).json({
      status: 'error',
      message: 'Corpo da requisição excede o limite de 2MB',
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
