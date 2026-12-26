import request from 'supertest';

import env from '@/infrastructure/config/env';
import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';
import router from '@/presentation/routes/employee.router';

import { asJson, bearer, makeRouterApp } from '../../helpers/app';
import { IDS, makeEmployee } from '../../helpers/fixtures';

jest.mock('@/infrastructure/repositories/prisma.employee.repository');
jest.mock('@/presentation/middlewares/rate.limit', () =>
  jest.requireActual('../../helpers/app').rateLimitMockModule(),
);

const employees = jest.mocked(PrismaEmployeeRepository.prototype);
const mutableEnv = env as { NODE_ENV: string };

const app = makeRouterApp(router);
const auth = bearer(IDS.employee);
const url = `/api/users/employees/${IDS.employee}`;

describe('employee router', () => {
  describe('GET /api/users/employees', () => {
    afterEach(() => {
      mutableEnv.NODE_ENV = 'test';
    });

    it('should list the employees outside production', async () => {
      const list = [makeEmployee()];
      employees.listAll.mockResolvedValue(list);

      const response = await request(app).get('/api/users/employees');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(asJson(list));
    });

    it('should not exist in production', async () => {
      mutableEnv.NODE_ENV = 'production';

      const response = await request(app).get('/api/users/employees');

      expect(response.status).toBe(404);
      expect(employees.listAll).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/users/employees/:id', () => {
    it('should return the authenticated employee', async () => {
      const employee = makeEmployee();
      employees.listOne.mockResolvedValue(employee);

      const response = await request(app).get(url).set('Authorization', auth);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(asJson(employee));
    });

    it('should answer 403 for another employee', async () => {
      const response = await request(app)
        .get(url)
        .set('Authorization', bearer('another-user'));

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/users/employees', () => {
    const body = {
      name: 'Ana Lima',
      email: 'Ana@Empresa.com',
      password: 'secret123',
    };

    it('should let an employee register another employee', async () => {
      employees.existsById.mockResolvedValue(true);
      employees.existsByEmail.mockResolvedValue(false);

      const response = await request(app)
        .post('/api/users/employees')
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(201);
      expect(response.headers['x-rate-limit']).toBe('create-employee');
      expect(response.body.message).toBe('Funcionário criado com sucesso');
      expect(employees.existsById).toHaveBeenCalledWith(IDS.employee);
      expect(employees.create).toHaveBeenCalledWith({
        name: 'Ana Lima',
        email: 'ana@empresa.com',
        passwordHash: expect.stringMatching(/^\$2[aby]\$10\$/),
      });
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app)
        .post('/api/users/employees')
        .send(body);

      expect(response.status).toBe(401);
      expect(employees.create).not.toHaveBeenCalled();
    });

    it('should answer 403 when the user is not an employee', async () => {
      employees.existsById.mockResolvedValue(false);

      const response = await request(app)
        .post('/api/users/employees')
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(403);
      expect(employees.create).not.toHaveBeenCalled();
    });

    it('should answer 409 when the e-mail is taken', async () => {
      employees.existsById.mockResolvedValue(true);
      employees.existsByEmail.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/users/employees')
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(409);
    });

    it('should answer 400 for an invalid body', async () => {
      employees.existsById.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/users/employees')
        .set('Authorization', auth)
        .send({ ...body, email: 'ana' });

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/users/employees/:id', () => {
    it('should update only the name of the authenticated employee', async () => {
      employees.listOne.mockResolvedValue(makeEmployee());

      const response = await request(app)
        .put(url)
        .set('Authorization', auth)
        .send({ name: 'João Pereira', email: 'ignored@empresa.com' });

      expect(response.status).toBe(204);
      expect(employees.update).toHaveBeenCalledWith(IDS.employee, {
        name: 'João Pereira',
      });
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .put(url)
        .set('Authorization', auth)
        .send({});

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/users/employees/:id', () => {
    it('should delete the authenticated employee', async () => {
      employees.listOne.mockResolvedValue(makeEmployee());

      const response = await request(app)
        .delete(url)
        .set('Authorization', auth);

      expect(response.status).toBe(204);
      expect(employees.delete).toHaveBeenCalledWith(IDS.employee);
    });

    it('should answer 401 without a token', async () => {
      const response = await request(app).delete(url);

      expect(response.status).toBe(401);
    });
  });
});
