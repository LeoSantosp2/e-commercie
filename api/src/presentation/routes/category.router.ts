import { Router } from 'express';

import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';

import { ListAllUseCase } from '@/application/use-case/category/listAll.useCase';
import { CreateUseCase } from '@/application/use-case/category/create.useCase';

import { CategoryController } from '@/presentation/controllers/category.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';

import { categorySchema } from '@/presentation/validations/category.validation';

const categoryRepository = new PrismaCategoryRepository();

const listAllUseCase = new ListAllUseCase(categoryRepository);
const createUseCase = new CreateUseCase(categoryRepository);

const categoryController = new CategoryController(
  listAllUseCase,
  createUseCase,
);

const router = Router();

router.get('/categories', categoryController.GET);
router.post(
  '/categories',
  validateBody(categorySchema),
  categoryController.POST,
);

export default router;
