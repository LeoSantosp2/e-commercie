import { Router } from 'express';

import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';

import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/employee/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/employee/create.useCase';
import { UpdateUseCase } from '@/application/use-case/employee/update.useCase';
import { DeleteUseCase } from '@/application/use-case/employee/delete.useCase';

import { BcryptPasswordHasher } from '@/infrastructure/security/bcrypt.password.hasher';
import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';

import { EmployeeController } from '@/presentation/controllers/employee.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';
import { ensureAuthenticated } from '@/presentation/middlewares/ensure.authenticated';
import { employeeOnly } from '@/presentation/middlewares/employee.only';
import { ensureOwner } from '@/presentation/middlewares/ensure.owner';
import { ensureNonProduction } from '@/presentation/middlewares/ensure.non.production';
import { createEmployeeRateLimit } from '@/presentation/middlewares/rate.limit';

import {
  employeeSchema,
  updateEmployeeSchema,
} from '@/presentation/validations/employee.validation';

const employeeRepository = new PrismaEmployeeRepository();
const passwordHasher = new BcryptPasswordHasher();

const listAllUseCase = new ListAllUseCase(employeeRepository);
const listOneUseCase = new ListOneUseCase(employeeRepository);
const createUseCase = new CreateUseCase(employeeRepository, passwordHasher);
const updateUseCase = new UpdateUseCase(employeeRepository);
const deleteUseCase = new DeleteUseCase(employeeRepository);

const employeeController = new EmployeeController(
  listAllUseCase,
  listOneUseCase,
  createUseCase,
  updateUseCase,
  deleteUseCase,
);

const authenticate = ensureAuthenticated(new JwtAccessTokenProvider());

const router = Router();

router.get('/users/employees', ensureNonProduction, employeeController.GET);
router.get(
  '/users/employees/:id',
  authenticate,
  ensureOwner(),
  employeeController.SHOW,
);
// Somente funcionários podem cadastrar novos funcionários
router.post(
  '/users/employees',
  createEmployeeRateLimit,
  ...employeeOnly,
  validateBody(employeeSchema),
  employeeController.POST,
);
router.put(
  '/users/employees/:id',
  authenticate,
  ensureOwner(),
  validateBody(updateEmployeeSchema),
  employeeController.PUT,
);
router.delete(
  '/users/employees/:id',
  authenticate,
  ensureOwner(),
  employeeController.DELETE,
);

export default router;
