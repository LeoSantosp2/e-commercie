import { Router } from 'express';

import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';

import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/employee/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/employee/create.useCase';

import { BcryptPasswordHasher } from '@/infrastructure/security/bcrypt.password.hasher';

import { EmployeeController } from '@/presentation/controllers/employee.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';

import { employeeSchema } from '@/presentation/validations/employee.validation';

const employeeRepository = new PrismaEmployeeRepository();
const passwordHasher = new BcryptPasswordHasher();

const listAllUseCase = new ListAllUseCase(employeeRepository);
const listOneUseCase = new ListOneUseCase(employeeRepository);
const createUseCase = new CreateUseCase(employeeRepository, passwordHasher);

const employeeController = new EmployeeController(
  listAllUseCase,
  listOneUseCase,
  createUseCase,
);

const router = Router();

router.get('/users/employees', employeeController.GET);
router.get('/users/employees/:id', employeeController.SHOW);
router.post(
  '/users/employees',
  validateBody(employeeSchema),
  employeeController.POST,
);

export default router;
