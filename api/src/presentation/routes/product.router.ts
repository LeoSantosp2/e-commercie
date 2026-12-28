import { Router } from 'express';

import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';
import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';
import { PrismaImageRepository } from '@/infrastructure/repositories/prisma.image.repository';
import { DiskImageStorage } from '@/infrastructure/storage/disk.image.storage';

import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/product/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/product/create.useCase';
import { UpdateUseCase } from '@/application/use-case/product/update.useCase';
import { DeleteUseCase } from '@/application/use-case/product/delete.useCase';

import { ProductController } from '@/presentation/controllers/product.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';
import { employeeOnly } from '@/presentation/middlewares/employee.only';

import { productSchema } from '@/presentation/validations/product.validation';

const productRepository = new PrismaProductRepository();
const categoryRepository = new PrismaCategoryRepository();
const imageRepository = new PrismaImageRepository();
const imageStorage = new DiskImageStorage();

const listAllUseCase = new ListAllUseCase(
  productRepository,
  categoryRepository,
);
const listOneUseCase = new ListOneUseCase(productRepository);
const createUseCase = new CreateUseCase(productRepository, categoryRepository);
const updateUseCase = new UpdateUseCase(productRepository, categoryRepository);
const deleteUseCase = new DeleteUseCase(
  productRepository,
  imageRepository,
  imageStorage,
);

const productController = new ProductController(
  listAllUseCase,
  listOneUseCase,
  createUseCase,
  updateUseCase,
  deleteUseCase,
);

const router = Router();

// Somente funcionários podem gerenciar produtos; a leitura é pública
router.get('/products', productController.GET);
router.get('/products/:id', productController.SHOW);
router.post(
  '/products',
  ...employeeOnly,
  validateBody(productSchema),
  productController.POST,
);
router.put(
  '/products/:id',
  ...employeeOnly,
  validateBody(productSchema),
  productController.PUT,
);
router.delete('/products/:id', ...employeeOnly, productController.DELETE);

export default router;
