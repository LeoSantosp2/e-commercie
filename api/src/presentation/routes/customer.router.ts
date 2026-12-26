import { Router } from 'express';

import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';

import { ListAllUseCase } from '@/application/use-case/customer/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/customer/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/customer/create.useCase';
import { UpdateUseCase } from '@/application/use-case/customer/update.useCase';
import { DeleteUseCase } from '@/application/use-case/customer/delete.useCase';

import { BcryptPasswordHasher } from '@/infrastructure/security/bcrypt.password.hasher';

import { CustomerController } from '@/presentation/controllers/customer.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';

import {
  customerSchema,
  updateCustomerSchema,
} from '@/presentation/validations/customer.validation';

const customerRepository = new PrismaCustomerRepository();
const passwordHasher = new BcryptPasswordHasher();

const listAllUseCase = new ListAllUseCase(customerRepository);
const listOneUseCase = new ListOneUseCase(customerRepository);
const createUseCase = new CreateUseCase(customerRepository, passwordHasher);
const updateUseCase = new UpdateUseCase(customerRepository);
const deleteUseCase = new DeleteUseCase(customerRepository);

const customerController = new CustomerController(
  listAllUseCase,
  listOneUseCase,
  createUseCase,
  updateUseCase,
  deleteUseCase,
);

const router = Router();

router.get('/users/customers', customerController.GET);
router.get('/users/customers/:id', customerController.SHOW);
router.post(
  '/users/customers',
  validateBody(customerSchema),
  customerController.POST,
);
router.put(
  '/users/customers/:id',
  validateBody(updateCustomerSchema),
  customerController.PUT,
);
router.delete('/users/customers/:id', customerController.DELETE);

export default router;
