import { Router } from 'express';

import { upload } from '@/infrastructure/config/multer';
import { PrismaImageRepository } from '@/infrastructure/repositories/prisma.image.repository';
import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';
import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';
import { DiskImageStorage } from '@/infrastructure/storage/disk.image.storage';

import { ListByProductUseCase } from '@/application/use-case/image/listByProduct.useCase';
import { CreateUseCase } from '@/application/use-case/image/create.useCase';
import { UpdateUseCase } from '@/application/use-case/image/update.useCase';
import { DeleteUseCase } from '@/application/use-case/image/delete.useCase';

import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';

import { ImageController } from '@/presentation/controllers/image.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';
import { ensureAuthenticated } from '@/presentation/middlewares/ensure.authenticated';
import { ensureEmployee } from '@/presentation/middlewares/ensure.employee';

import { imageSchema } from '@/presentation/validations/image.validation';

const MAX_FILES = 10;

const imageRepository = new PrismaImageRepository();
const productRepository = new PrismaProductRepository();
const imageStorage = new DiskImageStorage();

const listByProductUseCase = new ListByProductUseCase(
  imageRepository,
  productRepository,
);
const createUseCase = new CreateUseCase(
  imageRepository,
  productRepository,
  imageStorage,
);
const updateUseCase = new UpdateUseCase(imageRepository);
const deleteUseCase = new DeleteUseCase(imageRepository, imageStorage);

const imageController = new ImageController(
  listByProductUseCase,
  createUseCase,
  updateUseCase,
  deleteUseCase,
);

// Somente funcionários podem gerenciar imagens; a listagem é pública
const employeeOnly = [
  ensureAuthenticated(new JwtAccessTokenProvider()),
  ensureEmployee(new PrismaEmployeeRepository()),
];

const router = Router();

router.get('/products/:productId/images', imageController.GET);
router.post(
  '/products/:productId/images',
  ...employeeOnly,
  upload.array('images', MAX_FILES),
  imageController.POST,
);
router.put(
  '/images/:id',
  ...employeeOnly,
  validateBody(imageSchema),
  imageController.PUT,
);
router.delete('/images/:id', ...employeeOnly, imageController.DELETE);

export default router;
