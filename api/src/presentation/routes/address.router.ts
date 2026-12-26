import { Router } from 'express';

import { PrismaAddressRepository } from '@/infrastructure/repositories/prisma.address.repository';
import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';

import { CreateUseCase } from '@/application/use-case/address/create.useCase';

import { AddressController } from '@/presentation/controllers/address.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';

import { addressSchema } from '@/presentation/validations/address.validation';

const addressRepository = new PrismaAddressRepository();
const customerRepository = new PrismaCustomerRepository();

const createUseCase = new CreateUseCase(addressRepository, customerRepository);

const addressController = new AddressController(createUseCase);

const router = Router();

router.post(
  '/users/customers/:customerId/address',
  validateBody(addressSchema),
  addressController.POST,
);

export default router;
