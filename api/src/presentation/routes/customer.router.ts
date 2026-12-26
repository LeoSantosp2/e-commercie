import { Router } from 'express';

import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';

import { ListAllUseCase } from '@/application/use-case/customer/listAll.useCase';

import { CustomerController } from '@/presentation/controllers/customer.controller';

const customerRepository = new PrismaCustomerRepository();

const listAllUseCase = new ListAllUseCase(customerRepository);

const customerController = new CustomerController(listAllUseCase);

const router = Router();

router.get('/users/customers', customerController.GET);

export default router;
