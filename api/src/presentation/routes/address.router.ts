import { Router } from 'express';

import { PrismaAddressRepository } from '@/infrastructure/repositories/prisma.address.repository';
import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';

import { CreateUseCase } from '@/application/use-case/address/create.useCase';
import { UpdateUseCase } from '@/application/use-case/address/update.useCase';

import { AddressController } from '@/presentation/controllers/address.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';

import { addressSchema } from '@/presentation/validations/address.validation';

const addressRepository = new PrismaAddressRepository();
const customerRepository = new PrismaCustomerRepository();

const createUseCase = new CreateUseCase(addressRepository, customerRepository);

const updateUseCase = new UpdateUseCase(addressRepository);

const addressController = new AddressController(createUseCase, updateUseCase);

const router = Router();

router.post(
  '/users/customers/:customerId/address',
  validateBody(addressSchema),
  addressController.POST,
);
router.put(
  '/users/customers/:customerId/address/:addressId',
  validateBody(addressSchema),
  addressController.PUT,
);

export default router;
