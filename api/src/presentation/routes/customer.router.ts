import { Router } from 'express';

import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';

import { ListAllUseCase } from '@/application/use-case/customer/listAll.UseCase';
import { ListOneUseCase } from '@/application/use-case/customer/listOne.useCase';

import { CustomerController } from '@/presentation/controllers/customer.controller';

const customerRepository = new PrismaCustomerRepository();

const listAllUseCase = new ListAllUseCase(customerRepository);
const listOneUseCase = new ListOneUseCase(customerRepository);

const customerController = new CustomerController(
  listAllUseCase,
  listOneUseCase,
);

const router = Router();

router.get('/users/customers', customerController.GET);
router.get('/users/customers/:id', customerController.SHOW);

export default router;
