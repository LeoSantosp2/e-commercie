import { Router } from 'express';

import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';

import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/employee/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/employee/create.useCase';
import { UpdateUseCase } from '@/application/use-case/employee/update.useCase';
import { DeleteUseCase } from '@/application/use-case/employee/delete.useCase';

import { BcryptPasswordHasher } from '@/infrastructure/security/bcrypt.password.hasher';

import { EmployeeController } from '@/presentation/controllers/employee.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';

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

const router = Router();

router.get('/users/employees', employeeController.GET);
router.get('/users/employees/:id', employeeController.SHOW);
router.post(
  '/users/employees',
  validateBody(employeeSchema),
  employeeController.POST,
);
router.put(
  '/users/employees/:id',
  validateBody(updateEmployeeSchema),
  employeeController.PUT,
);
router.delete('/users/employees/:id', employeeController.DELETE);

export default router;
