import { Router } from 'express';

import { PrismaReviewRepository } from '@/infrastructure/repositories/prisma.review.repository';
import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';
import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';
import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';

import { ListByProductUseCase } from '@/application/use-case/review/listByProduct.useCase';
import { CreateUseCase } from '@/application/use-case/review/create.useCase';
import { UpdateUseCase } from '@/application/use-case/review/update.useCase';
import { DeleteUseCase } from '@/application/use-case/review/delete.useCase';

import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';

import { ReviewController } from '@/presentation/controllers/review.controller';

import { validateBody } from '@/presentation/middlewares/validate.body';
import { ensureAuthenticated } from '@/presentation/middlewares/ensure.authenticated';
import { ensureCustomer } from '@/presentation/middlewares/ensure.customer';

import { reviewSchema } from '@/presentation/validations/review.validation';

const reviewRepository = new PrismaReviewRepository();
const productRepository = new PrismaProductRepository();
const customerRepository = new PrismaCustomerRepository();
const employeeRepository = new PrismaEmployeeRepository();

const listByProductUseCase = new ListByProductUseCase(
  reviewRepository,
  productRepository,
);
const createUseCase = new CreateUseCase(reviewRepository, productRepository);
const updateUseCase = new UpdateUseCase(reviewRepository);
const deleteUseCase = new DeleteUseCase(reviewRepository, employeeRepository);

const reviewController = new ReviewController(
  listByProductUseCase,
  createUseCase,
  updateUseCase,
  deleteUseCase,
);

const authenticate = ensureAuthenticated(new JwtAccessTokenProvider());
const customerOnly = [authenticate, ensureCustomer(customerRepository)];

const router = Router();

// A listagem é pública e somente clientes avaliam. A autoria é verificada nos
// casos de uso, pois a remoção também é permitida a funcionários
router.get('/products/:productId/reviews', reviewController.GET);
router.post(
  '/products/:productId/reviews',
  ...customerOnly,
  validateBody(reviewSchema),
  reviewController.POST,
);
router.put(
  '/reviews/:id',
  ...customerOnly,
  validateBody(reviewSchema),
  reviewController.PUT,
);
router.delete('/reviews/:id', authenticate, reviewController.DELETE);

export default router;
