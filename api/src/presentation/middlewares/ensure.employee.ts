import { Request, Response, NextFunction } from 'express';

import { EmployeeRepository } from '@/domain/entities/employee.entity';

import { ForbiddenError, UnauthorizedError } from '@/domain/errors/app.error';

// Permite o acesso somente quando o usuário autenticado está cadastrado como funcionário
export const ensureEmployee =
  (employeeRepository: EmployeeRepository) =>
  async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new UnauthorizedError('Usuário não autenticado');
    }

    if (!(await employeeRepository.existsById(req.user.id))) {
      throw new ForbiddenError('Acesso permitido somente para funcionários');
    }

    return next();
  };
