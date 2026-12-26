import { Request, Response, NextFunction } from 'express';

import { CustomerRepository } from '@/domain/entities/customer.entity';

import { ForbiddenError, UnauthorizedError } from '@/domain/errors/app.error';

// Permite o acesso somente quando o usuário autenticado está cadastrado como cliente
export const ensureCustomer =
  (customerRepository: CustomerRepository) =>
  async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new UnauthorizedError('Usuário não autenticado');
    }

    if (!(await customerRepository.existsById(req.user.id))) {
      throw new ForbiddenError('Acesso permitido somente para clientes');
    }

    return next();
  };
