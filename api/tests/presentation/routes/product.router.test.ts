import request from 'supertest';

import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';
import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';
import { PrismaImageRepository } from '@/infrastructure/repositories/prisma.image.repository';
import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';
import { DiskImageStorage } from '@/infrastructure/storage/disk.image.storage';
import router from '@/presentation/routes/product.router';

import { asJson, bearer, makeRouterApp } from '../../helpers/app';
import {
  IDS,
  makeCategory,
  makeImage,
  makeProduct,
} from '../../helpers/fixtures';

jest.mock('@/infrastructure/repositories/prisma.category.repository');
jest.mock('@/infrastructure/repositories/prisma.employee.repository');
jest.mock('@/infrastructure/repositories/prisma.image.repository');
jest.mock('@/infrastructure/repositories/prisma.product.repository');
jest.mock('@/infrastructure/storage/disk.image.storage');

const categories = jest.mocked(PrismaCategoryRepository.prototype);
const employees = jest.mocked(PrismaEmployeeRepository.prototype);
const images = jest.mocked(PrismaImageRepository.prototype);
const products = jest.mocked(PrismaProductRepository.prototype);
const storage = jest.mocked(DiskImageStorage.prototype);

const app = makeRouterApp(router);
const auth = bearer(IDS.employee);

const body = {
  name: 'Notebook',
  description: 'Notebook com 16GB de RAM',
  price: 499990,
  categoryId: IDS.category,
  stocks: [
    { size: 'P' as const, quantity: 10 },
    { size: 'GG' as const, quantity: 0 },
  ],
};

describe('product router', () => {
  beforeEach(() => {
    employees.existsById.mockResolvedValue(true);
  });

  describe('GET /api/products', () => {
    it('should list a page of products without authentication', async () => {
      const list = [makeProduct()];
      products.listAll.mockResolvedValue([list, 1]);

      const response = await request(app).get('/api/products?skip=0&limit=10');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ data: asJson(list), total: 1 });
      expect(products.listAll).toHaveBeenCalledWith(0, 10, {
        categoryId: undefined,
      });
    });

    it('should filter by an existing category', async () => {
      categories.listOne.mockResolvedValue(makeCategory());
      products.listAll.mockResolvedValue([[], 0]);

      const response = await request(app).get(
        `/api/products?skip=0&limit=10&categoryId=${IDS.category}`,
      );

      expect(response.status).toBe(200);
      expect(categories.listOne).toHaveBeenCalledWith(IDS.category);
    });

    it('should answer 400 without skip and limit', async () => {
      const response = await request(app).get('/api/products');

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('skip ou limit inválido');
    });

    it('should combine the category, size, price and name filters', async () => {
      const list = [makeProduct()];
      categories.listOne.mockResolvedValue(makeCategory());
      products.listAll.mockResolvedValue([list, 1]);

      const response = await request(app).get(
        `/api/products?skip=0&limit=10&categoryId=${IDS.category}&size=GG&minPrice=10000&maxPrice=20000&name=%20Cal%C3%A7a%2050%25%20`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ data: asJson(list), total: 1 });
      expect(products.listAll).toHaveBeenCalledWith(0, 10, {
        categoryId: IDS.category,
        size: 'GG',
        minPrice: 10000,
        maxPrice: 20000,
        name: 'Calça 50%',
      });
    });

    it('should ignore an empty category', async () => {
      products.listAll.mockResolvedValue([[], 0]);

      const response = await request(app).get(
        '/api/products?skip=0&limit=10&categoryId=&size=P',
      );

      expect(response.status).toBe(200);
      expect(categories.listOne).not.toHaveBeenCalled();
      expect(products.listAll).toHaveBeenCalledWith(0, 10, {
        categoryId: '',
        size: 'P',
      });
    });

    it.each([
      ['size=XG', 'O tamanho deve ser P, M, G ou GG'],
      ['size=', 'O tamanho deve ser P, M, G ou GG'],
      ['size=P&size=M', 'O tamanho deve ser P, M, G ou GG'],
      ['minPrice=', 'minPrice ou maxPrice inválido'],
      ['maxPrice=abc', 'minPrice ou maxPrice inválido'],
      ['minPrice=-1', 'minPrice ou maxPrice inválido'],
      ['maxPrice=2147483648', 'minPrice ou maxPrice inválido'],
      ['minPrice=100&minPrice=200', 'minPrice ou maxPrice inválido'],
      [
        'minPrice=20000&maxPrice=10000',
        'minPrice não pode ser maior que maxPrice',
      ],
      ['name=', 'name inválido'],
      ['name=%20', 'name inválido'],
      ['name=a&name=b', 'name inválido'],
      ['name=%00', 'name inválido'],
      ['name=a%00b', 'name inválido'],
      ['name=%CC%81', 'name inválido'],
    ])('should answer 400 for %s', async (query, message) => {
      const response = await request(app).get(
        `/api/products?skip=0&limit=10&categoryId=${IDS.category}&${query}`,
      );

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ status: 'error', message });
      expect(categories.listOne).not.toHaveBeenCalled();
      expect(products.listAll).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/products/:id', () => {
    it('should return the product with its stocks without authentication', async () => {
      const product = makeProduct({
        stocks: [
          { size: 'P', quantity: 3 },
          { size: 'GG', quantity: 0 },
        ],
      });
      products.listOne.mockResolvedValue(product);

      const response = await request(app).get(`/api/products/${IDS.product}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(asJson(product));
      expect(products.listOne).toHaveBeenCalledWith(IDS.product);
      expect(products.listAll).not.toHaveBeenCalled();
    });

    it.each([[IDS.product], ['not-a-uuid']])(
      'should answer 404 when the product %s does not exist',
      async (id) => {
        products.listOne.mockResolvedValue(null);

        const response = await request(app).get(`/api/products/${id}`);

        expect(response.status).toBe(404);
        expect(response.body).toEqual({
          status: 'error',
          message: 'Produto não encontrado',
        });
        expect(products.listOne).toHaveBeenCalledWith(id);
      },
    );
  });

  describe('POST /api/products', () => {
    it('should create the product and return its id', async () => {
      categories.listOne.mockResolvedValue(makeCategory());
      products.create.mockResolvedValue(IDS.product);

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        status: 'success',
        message: 'Produto criado com sucesso',
        id: IDS.product,
      });
      expect(products.create).toHaveBeenCalledWith(body);
    });

    it('should answer 404 when the category does not exist', async () => {
      categories.listOne.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(404);
      expect(products.create).not.toHaveBeenCalled();
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', auth)
        .send({ ...body, price: 0 });

      expect(response.status).toBe(400);
      expect(products.create).not.toHaveBeenCalled();
    });

    it('should answer 400 for an invalid stock', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', auth)
        .send({ ...body, stocks: [{ size: 'XG', quantity: 1 }] });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        status: 'error',
        message: 'Erro de validação',
        details: [
          expect.objectContaining({
            path: ['stocks', 0, 'size'],
            message: 'O tamanho deve ser P, M, G ou GG',
          }),
        ],
      });
      expect(products.create).not.toHaveBeenCalled();
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app).post('/api/products').send(body);

      expect(response.status).toBe(401);
      expect(products.create).not.toHaveBeenCalled();
    });

    it('should answer 403 when the user is not an employee', async () => {
      employees.existsById.mockResolvedValue(false);

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(403);
      expect(products.create).not.toHaveBeenCalled();
    });
  });

  describe('PUT /api/products/:id', () => {
    it('should update the product', async () => {
      products.listOne.mockResolvedValue(makeProduct());
      categories.listOne.mockResolvedValue(makeCategory());

      const response = await request(app)
        .put(`/api/products/${IDS.product}`)
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(204);
      expect(products.update).toHaveBeenCalledWith(IDS.product, body);
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .put(`/api/products/${IDS.product}`)
        .set('Authorization', auth)
        .send({});

      expect(response.status).toBe(400);
      expect(products.update).not.toHaveBeenCalled();
    });

    it('should accept an empty stock list', async () => {
      products.listOne.mockResolvedValue(makeProduct());
      categories.listOne.mockResolvedValue(makeCategory());

      const response = await request(app)
        .put(`/api/products/${IDS.product}`)
        .set('Authorization', auth)
        .send({ ...body, stocks: [] });

      expect(response.status).toBe(204);
      expect(products.update).toHaveBeenCalledWith(IDS.product, {
        ...body,
        stocks: [],
      });
    });

    it.each([
      ['missing', undefined],
      [
        'repeated',
        [
          { size: 'P', quantity: 1 },
          { size: 'P', quantity: 2 },
        ],
      ],
    ])('should answer 400 for %s stocks', async (_, stocks) => {
      const response = await request(app)
        .put(`/api/products/${IDS.product}`)
        .set('Authorization', auth)
        .send({ ...body, stocks });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual([
        expect.objectContaining({ path: ['stocks'] }),
      ]);
      expect(products.update).not.toHaveBeenCalled();
    });

    it('should answer 404 when the product does not exist', async () => {
      products.listOne.mockResolvedValue(null);
      categories.listOne.mockResolvedValue(makeCategory());

      const response = await request(app)
        .put(`/api/products/${IDS.product}`)
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(404);
      expect(products.update).not.toHaveBeenCalled();
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app)
        .put(`/api/products/${IDS.product}`)
        .send(body);

      expect(response.status).toBe(401);
      expect(products.update).not.toHaveBeenCalled();
    });

    it('should answer 403 when the user is not an employee', async () => {
      employees.existsById.mockResolvedValue(false);

      const response = await request(app)
        .put(`/api/products/${IDS.product}`)
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(403);
      expect(products.update).not.toHaveBeenCalled();
    });
  });

  describe('DELETE /api/products/:id', () => {
    it('should delete the product and its image files', async () => {
      products.listOne.mockResolvedValue(makeProduct());
      images.listByProduct.mockResolvedValue([makeImage()]);

      const response = await request(app)
        .delete(`/api/products/${IDS.product}`)
        .set('Authorization', auth);

      expect(response.status).toBe(204);
      expect(products.delete).toHaveBeenCalledWith(IDS.product);
      expect(storage.delete).toHaveBeenCalledWith(['image.jpg']);
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app).delete(
        `/api/products/${IDS.product}`,
      );

      expect(response.status).toBe(401);
      expect(products.delete).not.toHaveBeenCalled();
    });

    it('should answer 403 when the user is not an employee', async () => {
      employees.existsById.mockResolvedValue(false);

      const response = await request(app)
        .delete(`/api/products/${IDS.product}`)
        .set('Authorization', auth);

      expect(response.status).toBe(403);
      expect(products.delete).not.toHaveBeenCalled();
    });
  });
});
