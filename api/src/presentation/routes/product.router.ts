import { Router } from 'express';

import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';
import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';

import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';

import { ProductController } from '@/presentation/controllers/product.controller';

const productRepository = new PrismaProductRepository();
const categoryRepository = new PrismaCategoryRepository();

const listAllUseCase = new ListAllUseCase(
  productRepository,
  categoryRepository,
);

const productController = new ProductController(listAllUseCase);

const router = Router();

router.get('/products', productController.GET);

export default router;
