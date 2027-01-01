import request from 'supertest';

import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';
import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';
import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';
import { PrismaReviewRepository } from '@/infrastructure/repositories/prisma.review.repository';
import router from '@/presentation/routes/review.router';

import { asJson, bearer, makeRouterApp } from '../../helpers/app';
import { IDS, makeProduct, makeReview } from '../../helpers/fixtures';

jest.mock('@/infrastructure/repositories/prisma.customer.repository');
jest.mock('@/infrastructure/repositories/prisma.employee.repository');
jest.mock('@/infrastructure/repositories/prisma.product.repository');
jest.mock('@/infrastructure/repositories/prisma.review.repository');

const customers = jest.mocked(PrismaCustomerRepository.prototype);
const employees = jest.mocked(PrismaEmployeeRepository.prototype);
const products = jest.mocked(PrismaProductRepository.prototype);
const reviews = jest.mocked(PrismaReviewRepository.prototype);

const app = makeRouterApp(router);
const productReviewsUrl = `/api/products/${IDS.product}/reviews`;
const reviewUrl = `/api/reviews/${IDS.review}`;
const body = { rating: 4, comment: 'Muito bom' };

const error = (message: string) => ({ status: 'error', message });

describe('review router', () => {
  // IDS.customer é o autor da avaliação, IDS.user é outro cliente e
  // IDS.employee é somente funcionário
  beforeEach(() => {
    customers.existsById.mockImplementation(async (id) => id !== IDS.employee);
    employees.existsById.mockImplementation(async (id) => id === IDS.employee);
    products.listOne.mockResolvedValue(makeProduct());
    reviews.listOne.mockResolvedValue(makeReview());
    reviews.create.mockResolvedValue(true);
  });

  describe('GET /api/products/:productId/reviews', () => {
    it('should list a page of reviews without authentication', async () => {
      const list = [makeReview()];
      reviews.listByProduct.mockResolvedValue([list, 11]);

      const response = await request(app).get(
        `${productReviewsUrl}?skip=10&limit=5`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ data: asJson(list), total: 11 });
      expect(reviews.listByProduct).toHaveBeenCalledWith(IDS.product, 10, 5);
    });

    it.each([
      '',
      '?skip=0',
      '?limit=10',
      '?skip=-1&limit=10',
      '?skip=0&limit=0',
    ])('should answer 400 for the query "%s"', async (query) => {
      const response = await request(app).get(`${productReviewsUrl}${query}`);

      expect(response.status).toBe(400);
      expect(response.body).toEqual(error('skip ou limit inválido'));
      expect(products.listOne).not.toHaveBeenCalled();
    });

    it('should answer 404 when the product does not exist', async () => {
      products.listOne.mockResolvedValue(null);

      const response = await request(app).get(
        `${productReviewsUrl}?skip=0&limit=10`,
      );

      expect(response.status).toBe(404);
      expect(response.body).toEqual(error('Produto não encontrado'));
    });
  });

  describe('POST /api/products/:productId/reviews', () => {
    const post = (userId: string, data: object = body) =>
      request(app)
        .post(productReviewsUrl)
        .set('Authorization', bearer(userId))
        .send(data);

    it('should create the review of the authenticated customer', async () => {
      const response = await post(IDS.customer);

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        status: 'success',
        message: 'Avaliação criada com sucesso',
      });
      expect(reviews.create).toHaveBeenCalledWith(
        IDS.product,
        IDS.customer,
        body,
      );
    });

    it('should ignore the author and the product sent in the body', async () => {
      const response = await post(IDS.customer, {
        ...body,
        customerId: IDS.user,
        productId: 'other-product',
      });

      expect(response.status).toBe(201);
      expect(reviews.create).toHaveBeenCalledWith(
        IDS.product,
        IDS.customer,
        body,
      );
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await post(IDS.customer, { rating: 6 });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        ...error('Erro de validação'),
        details: [
          expect.objectContaining({
            path: ['rating'],
            message: 'A nota deve ser de 1 a 5',
          }),
        ],
      });
      expect(reviews.create).not.toHaveBeenCalled();
    });

    it('should answer 404 when the product does not exist', async () => {
      products.listOne.mockResolvedValue(null);

      const response = await post(IDS.customer);

      expect(response.status).toBe(404);
      expect(response.body).toEqual(error('Produto não encontrado'));
      expect(reviews.create).not.toHaveBeenCalled();
    });

    it('should answer 409 when the customer already reviewed the product', async () => {
      reviews.create.mockResolvedValue(false);

      const response = await post(IDS.customer);

      expect(response.status).toBe(409);
      expect(response.body).toEqual(error('Você já avaliou este produto'));
    });

    it('should answer 403 when the user is not a customer', async () => {
      const response = await post(IDS.employee);

      expect(response.status).toBe(403);
      expect(response.body).toEqual(
        error('Acesso permitido somente para clientes'),
      );
      expect(reviews.create).not.toHaveBeenCalled();
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app).post(productReviewsUrl).send(body);

      expect(response.status).toBe(401);
      expect(reviews.create).not.toHaveBeenCalled();
    });
  });

  describe('PUT /api/reviews/:id', () => {
    const put = (userId: string, data: object = body) =>
      request(app)
        .put(reviewUrl)
        .set('Authorization', bearer(userId))
        .send(data);

    it('should update the review of the author', async () => {
      const response = await put(IDS.customer);

      expect(response.status).toBe(204);
      expect(reviews.update).toHaveBeenCalledWith(IDS.review, body);
    });

    it('should accept a body without a comment', async () => {
      const response = await put(IDS.customer, { rating: 3 });

      expect(response.status).toBe(204);
      expect(reviews.update).toHaveBeenCalledWith(IDS.review, { rating: 3 });
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await put(IDS.customer, { comment: 'Sem nota' });

      expect(response.status).toBe(400);
      expect(reviews.update).not.toHaveBeenCalled();
    });

    it('should answer 404 when the review does not exist', async () => {
      reviews.listOne.mockResolvedValue(null);

      const response = await put(IDS.customer);

      expect(response.status).toBe(404);
      expect(response.body).toEqual(error('Avaliação não encontrada'));
      expect(reviews.update).not.toHaveBeenCalled();
    });

    it('should answer 403 when the customer is not the author', async () => {
      const response = await put(IDS.user);

      expect(response.status).toBe(403);
      expect(response.body).toEqual(error('Acesso negado'));
      expect(reviews.update).not.toHaveBeenCalled();
    });

    it('should answer 403 for an employee without a customer profile', async () => {
      const response = await put(IDS.employee);

      expect(response.status).toBe(403);
      expect(response.body).toEqual(
        error('Acesso permitido somente para clientes'),
      );
      expect(reviews.update).not.toHaveBeenCalled();
    });

    it('should answer 403 for an employee who is also a customer but not the author', async () => {
      customers.existsById.mockResolvedValue(true);

      const response = await put(IDS.employee);

      expect(response.status).toBe(403);
      expect(response.body).toEqual(error('Acesso negado'));
      expect(reviews.update).not.toHaveBeenCalled();
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app).put(reviewUrl).send(body);

      expect(response.status).toBe(401);
      expect(reviews.update).not.toHaveBeenCalled();
    });
  });

  describe('DELETE /api/reviews/:id', () => {
    const remove = (userId: string) =>
      request(app).delete(reviewUrl).set('Authorization', bearer(userId));

    it.each([
      ['the author', IDS.customer],
      ['an employee without a customer profile', IDS.employee],
    ])('should let %s delete the review', async (_, userId) => {
      const response = await remove(userId);

      expect(response.status).toBe(204);
      expect(reviews.delete).toHaveBeenCalledWith(IDS.review);
    });

    it('should answer 403 for another customer', async () => {
      const response = await remove(IDS.user);

      expect(response.status).toBe(403);
      expect(response.body).toEqual(error('Acesso negado'));
      expect(reviews.delete).not.toHaveBeenCalled();
    });

    it('should answer 404 when the review does not exist', async () => {
      reviews.listOne.mockResolvedValue(null);

      const response = await remove(IDS.employee);

      expect(response.status).toBe(404);
      expect(response.body).toEqual(error('Avaliação não encontrada'));
      expect(reviews.delete).not.toHaveBeenCalled();
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app).delete(reviewUrl);

      expect(response.status).toBe(401);
      expect(reviews.delete).not.toHaveBeenCalled();
    });
  });
});
