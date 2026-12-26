import { Router } from 'express';

import { PrismaAddressRepository } from '@/infrastructure/repositories/prisma.address.repository';
import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';

import { ListAllUseCase } from '@/application/use-case/address/listAll.useCase';
import { CreateUseCase } from '@/application/use-case/address/create.useCase';
import { UpdateUseCase } from '@/application/use-case/address/update.useCase';
import { DeleteUseCase } from '@/application/use-case/address/delete.useCase';

import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';

import { AddressController } from '@/presentation/controllers/address.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';
import { ensureAuthenticated } from '@/presentation/middlewares/ensure.authenticated';
import { ensureCustomer } from '@/presentation/middlewares/ensure.customer';
import { ensureOwner } from '@/presentation/middlewares/ensure.owner';

import { addressSchema } from '@/presentation/validations/address.validation';

const addressRepository = new PrismaAddressRepository();
const customerRepository = new PrismaCustomerRepository();

const listAllUseCase = new ListAllUseCase(addressRepository);
const createUseCase = new CreateUseCase(addressRepository, customerRepository);
const updateUseCase = new UpdateUseCase(addressRepository);
const deleteUseCase = new DeleteUseCase(addressRepository);

const addressController = new AddressController(
  listAllUseCase,
  createUseCase,
  updateUseCase,
  deleteUseCase,
);

const authenticate = ensureAuthenticated(new JwtAccessTokenProvider());

// Somente o próprio cliente pode gerenciar os seus endereços
const customerOnly = [
  authenticate,
  ensureCustomer(customerRepository),
  ensureOwner('customerId'),
];

const router = Router();

router.get(
  '/users/customers/:customerId/addresses',
  ...customerOnly,
  addressController.GET,
);
router.post(
  '/users/customers/:customerId/addresses',
  ...customerOnly,
  validateBody(addressSchema),
  addressController.POST,
);
router.put(
  '/users/customers/:customerId/addresses/:addressId',
  ...customerOnly,
  validateBody(addressSchema),
  addressController.PUT,
);
router.delete(
  '/users/customers/:customerId/addresses/:addressId',
  ...customerOnly,
  addressController.DELETE,
);

export default router;
