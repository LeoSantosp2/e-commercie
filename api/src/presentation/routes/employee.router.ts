import { Router } from 'express';

import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';

import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/employee/listOne.useCase';

import { EmployeeController } from '@/presentation/controllers/employee.controller';

const employeeRepository = new PrismaEmployeeRepository();

const listAllUseCase = new ListAllUseCase(employeeRepository);
const listOneUseCase = new ListOneUseCase(employeeRepository);

const employeeController = new EmployeeController(
  listAllUseCase,
  listOneUseCase,
);

const router = Router();

router.get('/users/employees', employeeController.GET);
router.get('/users/employees/:id', employeeController.SHOW);

export default router;
