import { Router } from 'express';

import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';
import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';

import { ListAllUseCase } from '@/application/use-case/category/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/category/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/category/create.useCase';
import { UpdateUseCase } from '@/application/use-case/category/update.useCase';
import { DeleteUseCase } from '@/application/use-case/category/delete.useCase';

import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';

import { CategoryController } from '@/presentation/controllers/category.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';
import { ensureAuthenticated } from '@/presentation/middlewares/ensure.authenticated';
import { ensureEmployee } from '@/presentation/middlewares/ensure.employee';

import { categorySchema } from '@/presentation/validations/category.validation';

const categoryRepository = new PrismaCategoryRepository();

const listAllUseCase = new ListAllUseCase(categoryRepository);
const listOneUseCase = new ListOneUseCase(categoryRepository);
const createUseCase = new CreateUseCase(categoryRepository);
const updateUseCase = new UpdateUseCase(categoryRepository);
const deleteUseCase = new DeleteUseCase(categoryRepository);

const categoryController = new CategoryController(
  listAllUseCase,
  listOneUseCase,
  createUseCase,
  updateUseCase,
  deleteUseCase,
);

// Somente funcionários podem acessar as rotas de categorias
const employeeOnly = [
  ensureAuthenticated(new JwtAccessTokenProvider()),
  ensureEmployee(new PrismaEmployeeRepository()),
];

const router = Router();

router.get('/categories', ...employeeOnly, categoryController.GET);
router.get('/categories/:id', ...employeeOnly, categoryController.SHOW);
router.post(
  '/categories',
  ...employeeOnly,
  validateBody(categorySchema),
  categoryController.POST,
);
router.put(
  '/categories/:id',
  ...employeeOnly,
  validateBody(categorySchema),
  categoryController.PUT,
);
router.delete('/categories/:id', ...employeeOnly, categoryController.DELETE);

export default router;
