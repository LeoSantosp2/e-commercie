import request from 'supertest';

import { PrismaCategoryRepository } from '@/infrastructure/repositories/prisma.category.repository';
import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';
import router from '@/presentation/routes/category.router';

import { asJson, bearer, makeRouterApp } from '../../helpers/app';
import { IDS, makeCategory } from '../../helpers/fixtures';

jest.mock('@/infrastructure/repositories/prisma.category.repository');
jest.mock('@/infrastructure/repositories/prisma.employee.repository');

const categories = jest.mocked(PrismaCategoryRepository.prototype);
const employees = jest.mocked(PrismaEmployeeRepository.prototype);

const app = makeRouterApp(router);
const auth = bearer(IDS.employee);

describe('category router', () => {
  beforeEach(() => {
    employees.existsById.mockResolvedValue(true);
  });

  describe('GET /api/categories', () => {
    it('should list the categories without authentication', async () => {
      const list = [makeCategory()];
      categories.listAll.mockResolvedValue(list);

      const response = await request(app).get('/api/categories');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(asJson(list));
    });
  });

  describe('GET /api/categories/:id', () => {
    it('should return the category', async () => {
      const category = makeCategory();
      categories.listOne.mockResolvedValue(category);

      const response = await request(app).get(
        `/api/categories/${IDS.category}`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual(asJson(category));
      expect(categories.listOne).toHaveBeenCalledWith(IDS.category);
    });

    it('should answer 404 when the category does not exist', async () => {
      categories.listOne.mockResolvedValue(null);

      const response = await request(app).get(
        `/api/categories/${IDS.category}`,
      );

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Categoria não encontrada');
    });
  });

  describe('POST /api/categories', () => {
    it('should create the category for an employee', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', auth)
        .send({ name: ' Eletrônicos ' });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        status: 'success',
        message: 'Categoria criada com sucesso',
      });
      expect(employees.existsById).toHaveBeenCalledWith(IDS.employee);
      expect(categories.create).toHaveBeenCalledWith({ name: 'Eletrônicos' });
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app)
        .post('/api/categories')
        .send({ name: 'Eletrônicos' });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Token de acesso não informado');
      expect(categories.create).not.toHaveBeenCalled();
    });

    it('should answer 401 with an invalid token', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', 'Bearer invalid')
        .send({ name: 'Eletrônicos' });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe(
        'Token de acesso inválido ou expirado',
      );
    });

    it('should answer 403 when the user is not an employee', async () => {
      employees.existsById.mockResolvedValue(false);

      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', auth)
        .send({ name: 'Eletrônicos' });

      expect(response.status).toBe(403);
      expect(response.body.message).toBe(
        'Acesso permitido somente para funcionários',
      );
      expect(categories.create).not.toHaveBeenCalled();
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', auth)
        .send({ name: '' });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        status: 'error',
        message: 'Erro de validação',
        details: [expect.objectContaining({ path: ['name'] })],
      });
      expect(categories.create).not.toHaveBeenCalled();
    });
  });

  describe('PUT /api/categories/:id', () => {
    it('should update the category', async () => {
      categories.listOne.mockResolvedValue(makeCategory());

      const response = await request(app)
        .put(`/api/categories/${IDS.category}`)
        .set('Authorization', auth)
        .send({ name: 'Informática' });

      expect(response.status).toBe(204);
      expect(categories.update).toHaveBeenCalledWith(IDS.category, {
        name: 'Informática',
      });
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .put(`/api/categories/${IDS.category}`)
        .set('Authorization', auth)
        .send({});

      expect(response.status).toBe(400);
      expect(categories.update).not.toHaveBeenCalled();
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app)
        .put(`/api/categories/${IDS.category}`)
        .send({ name: 'Informática' });

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /api/categories/:id', () => {
    it('should delete a category without products', async () => {
      categories.listOne.mockResolvedValue(makeCategory());
      categories.hasProducts.mockResolvedValue(false);

      const response = await request(app)
        .delete(`/api/categories/${IDS.category}`)
        .set('Authorization', auth);

      expect(response.status).toBe(204);
      expect(categories.delete).toHaveBeenCalledWith(IDS.category);
    });

    it('should answer 400 when the category has products', async () => {
      categories.listOne.mockResolvedValue(makeCategory());
      categories.hasProducts.mockResolvedValue(true);

      const response = await request(app)
        .delete(`/api/categories/${IDS.category}`)
        .set('Authorization', auth);

      expect(response.status).toBe(400);
      expect(categories.delete).not.toHaveBeenCalled();
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app).delete(
        `/api/categories/${IDS.category}`,
      );

      expect(response.status).toBe(401);
    });
  });
});
