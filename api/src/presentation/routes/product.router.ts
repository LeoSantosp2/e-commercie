import { Router } from 'express';

import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';
import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';

import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
import { CreateUseCase } from '@/application/use-case/product/create.useCase';
import { UpdateUseCase } from '@/application/use-case/product/update.useCase';

import { ProductController } from '@/presentation/controllers/product.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';

import { productSchema } from '@/presentation/validations/product.validation';

const productRepository = new PrismaProductRepository();
const categoryRepository = new PrismaCategoryRepository();

const listAllUseCase = new ListAllUseCase(
  productRepository,
  categoryRepository,
);
const createUseCase = new CreateUseCase(productRepository, categoryRepository);
const updateUseCase = new UpdateUseCase(productRepository, categoryRepository);

const productController = new ProductController(
  listAllUseCase,
  createUseCase,
  updateUseCase,
);

const router = Router();

router.get('/products', productController.GET);
router.post('/products', validateBody(productSchema), productController.POST);
router.put('/products/:id', validateBody(productSchema), productController.PUT);

export default router;
