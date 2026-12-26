import { Router } from 'express';

import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';

import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';

import { EmployeeController } from '@/presentation/controllers/employee.controller';

const employeeRepository = new PrismaEmployeeRepository();

const listAllUseCase = new ListAllUseCase(employeeRepository);

const employeeController = new EmployeeController(listAllUseCase);

const router = Router();

router.get('/users/employees', employeeController.GET);

export default router;
