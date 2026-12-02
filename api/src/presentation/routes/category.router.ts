import { Router } from 'express';

import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';

import { ListAllUseCase } from '@/application/use-case/category/listAll.useCase';

import { CategoryController } from '@/presentation/controllers/category.controller';

const categoryRepository = new PrismaCategoryRepository();

const listAllUseCase = new ListAllUseCase(categoryRepository);

const categoryController = new CategoryController(listAllUseCase);

const router = Router();

router.get('/categories', categoryController.GET);

export default router;
