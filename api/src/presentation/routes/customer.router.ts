import { Router } from 'express';

import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';

import { ListAllUseCase } from '@/application/use-case/customer/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/customer/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/customer/create.useCase';
import { UpdateUseCase } from '@/application/use-case/customer/update.useCase';
import { DeleteUseCase } from '@/application/use-case/customer/delete.useCase';

import { BcryptPasswordHasher } from '@/infrastructure/security/bcrypt.password.hasher';
import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';

import { CustomerController } from '@/presentation/controllers/customer.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';
import { ensureAuthenticated } from '@/presentation/middlewares/ensure.authenticated';
import { ensureOwner } from '@/presentation/middlewares/ensure.owner';
import { ensureNonProduction } from '@/presentation/middlewares/ensure.non.production';
import { createCustomerRateLimit } from '@/presentation/middlewares/rate.limit';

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

const authenticate = ensureAuthenticated(new JwtAccessTokenProvider());

const router = Router();

router.get('/users/customers', ensureNonProduction, customerController.GET);
router.get(
  '/users/customers/:id',
  authenticate,
  ensureOwner(),
  customerController.SHOW,
);
router.post(
  '/users/customers',
  createCustomerRateLimit,
  validateBody(customerSchema),
  customerController.POST,
);
router.put(
  '/users/customers/:id',
  authenticate,
  ensureOwner(),
  validateBody(updateCustomerSchema),
  customerController.PUT,
);
router.delete(
  '/users/customers/:id',
  authenticate,
  ensureOwner(),
  customerController.DELETE,
);

export default router;
