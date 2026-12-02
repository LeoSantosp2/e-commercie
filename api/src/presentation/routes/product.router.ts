import { Router } from 'express';

import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';
import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';

import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
import { CreateUseCase } from '@/application/use-case/product/create.useCase';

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

const productController = new ProductController(listAllUseCase, createUseCase);

const router = Router();

router.get('/products', productController.GET);
router.post('/products', validateBody(productSchema), productController.POST);

export default router;
