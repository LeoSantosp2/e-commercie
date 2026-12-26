import request from 'supertest';

import env from '@/infrastructure/config/env';
import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';
import router from '@/presentation/routes/customer.router';

import { asJson, bearer, makeRouterApp } from '../../helpers/app';
import { IDS, makeCustomer } from '../../helpers/fixtures';

jest.mock('@/infrastructure/repositories/prisma.customer.repository');
jest.mock('@/presentation/middlewares/rate.limit', () =>
  jest.requireActual('../../helpers/app').rateLimitMockModule(),
);

const customers = jest.mocked(PrismaCustomerRepository.prototype);
const mutableEnv = env as { NODE_ENV: string };

const app = makeRouterApp(router);
const auth = bearer(IDS.customer);
const url = `/api/users/customers/${IDS.customer}`;

describe('customer router', () => {
  describe('GET /api/users/customers', () => {
    afterEach(() => {
      mutableEnv.NODE_ENV = 'test';
    });

    it('should list the customers outside production', async () => {
      const list = [makeCustomer()];
      customers.listAll.mockResolvedValue(list);

      const response = await request(app).get('/api/users/customers');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(asJson(list));
    });

    it('should not exist in production', async () => {
      mutableEnv.NODE_ENV = 'production';

      const response = await request(app).get('/api/users/customers');

      expect(response.status).toBe(404);
      expect(customers.listAll).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/users/customers/:id', () => {
    it('should return the authenticated customer', async () => {
      const customer = makeCustomer();
      customers.listOne.mockResolvedValue(customer);

      const response = await request(app).get(url).set('Authorization', auth);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(asJson(customer));
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app).get(url);

      expect(response.status).toBe(401);
    });

    it('should answer 403 for another customer', async () => {
      const response = await request(app)
        .get(url)
        .set('Authorization', bearer('another-user'));

      expect(response.status).toBe(403);
      expect(customers.listOne).not.toHaveBeenCalled();
    });
  });

  describe('POST /api/users/customers', () => {
    const body = {
      name: 'Maria Silva',
      email: 'Maria@Email.com',
      password: 'secret123',
      cpf: '529.982.247-25',
    };

    it('should register the customer with a hashed password', async () => {
      customers.existsByEmail.mockResolvedValue(false);
      customers.existsByCpf.mockResolvedValue(false);

      const response = await request(app)
        .post('/api/users/customers')
        .send(body);

      expect(response.status).toBe(201);
      expect(response.headers['x-rate-limit']).toBe('create-customer');
      expect(response.body.message).toBe('Cliente criado com sucesso');
      expect(customers.create).toHaveBeenCalledWith({
        name: 'Maria Silva',
        email: 'maria@email.com',
        cpf: '52998224725',
        passwordHash: expect.stringMatching(/^\$2[aby]\$10\$/),
      });
    });

    it('should answer 409 when the e-mail is taken', async () => {
      customers.existsByEmail.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/users/customers')
        .send(body);

      expect(response.status).toBe(409);
      expect(response.body.message).toBe('E-mail já cadastrado');
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .post('/api/users/customers')
        .send({ ...body, password: '123' });

      expect(response.status).toBe(400);
      expect(customers.create).not.toHaveBeenCalled();
    });
  });

  describe('PUT /api/users/customers/:id', () => {
    it('should update the authenticated customer', async () => {
      customers.listOne.mockResolvedValue(makeCustomer());

      const response = await request(app)
        .put(url)
        .set('Authorization', auth)
        .send({ name: 'Maria Souza', email: 'ignored@email.com' });

      expect(response.status).toBe(204);
      expect(customers.update).toHaveBeenCalledWith(IDS.customer, {
        name: 'Maria Souza',
      });
    });

    it('should answer 403 for another customer', async () => {
      const response = await request(app)
        .put(url)
        .set('Authorization', bearer('another-user'))
        .send({ name: 'Maria Souza' });

      expect(response.status).toBe(403);
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .put(url)
        .set('Authorization', auth)
        .send({ name: '' });

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/users/customers/:id', () => {
    it('should delete the authenticated customer', async () => {
      customers.listOne.mockResolvedValue(makeCustomer());

      const response = await request(app)
        .delete(url)
        .set('Authorization', auth);

      expect(response.status).toBe(204);
      expect(customers.delete).toHaveBeenCalledWith(IDS.customer);
    });

    it('should answer 404 when the customer does not exist', async () => {
      customers.listOne.mockResolvedValue(null);

      const response = await request(app)
        .delete(url)
        .set('Authorization', auth);

      expect(response.status).toBe(404);
      expect(customers.delete).not.toHaveBeenCalled();
    });
  });
});
