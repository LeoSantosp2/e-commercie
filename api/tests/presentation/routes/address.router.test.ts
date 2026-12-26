import request from 'supertest';

import { PrismaAddressRepository } from '@/infrastructure/repositories/prisma.address.repository';
import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';
import router from '@/presentation/routes/address.router';

import { asJson, bearer, makeRouterApp } from '../../helpers/app';
import { IDS, makeAddress, makeCustomer } from '../../helpers/fixtures';

jest.mock('@/infrastructure/repositories/prisma.address.repository');
jest.mock('@/infrastructure/repositories/prisma.customer.repository');

const addresses = jest.mocked(PrismaAddressRepository.prototype);
const customers = jest.mocked(PrismaCustomerRepository.prototype);

const app = makeRouterApp(router);
const auth = bearer(IDS.customer);

const base = `/api/users/customers/${IDS.customer}/addresses`;

const body = {
  address: 'Rua das Flores',
  number: 100,
  neighborhood: 'Centro',
  zipCode: '01001-000',
  city: 'São Paulo',
  state: 'sp',
};

const parsedBody = { ...body, zipCode: '01001000', state: 'SP' };

describe('address router', () => {
  beforeEach(() => {
    customers.existsById.mockResolvedValue(true);
  });

  describe('access control', () => {
    it('should answer 401 without a token', async () => {
      const response = await request(app).get(base);

      expect(response.status).toBe(401);
      expect(addresses.listAll).not.toHaveBeenCalled();
    });

    it('should answer 403 when the user is not a customer', async () => {
      customers.existsById.mockResolvedValue(false);

      const response = await request(app).get(base).set('Authorization', auth);

      expect(response.status).toBe(403);
      expect(response.body.message).toBe(
        'Acesso permitido somente para clientes',
      );
    });

    it('should answer 403 for the addresses of another customer', async () => {
      const response = await request(app)
        .get('/api/users/customers/another-customer/addresses')
        .set('Authorization', auth);

      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Acesso negado');
      expect(addresses.listAll).not.toHaveBeenCalled();
    });
  });

  it('GET should list the addresses of the customer', async () => {
    const list = [makeAddress()];
    addresses.listAll.mockResolvedValue(list);

    const response = await request(app).get(base).set('Authorization', auth);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(asJson(list));
    expect(addresses.listAll).toHaveBeenCalledWith(IDS.customer);
  });

  describe('POST', () => {
    it('should create the address with the normalized body', async () => {
      customers.listOne.mockResolvedValue(makeCustomer());

      const response = await request(app)
        .post(base)
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('Endereço criado com sucesso');
      expect(addresses.create).toHaveBeenCalledWith(IDS.customer, parsedBody);
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .post(base)
        .set('Authorization', auth)
        .send({ ...body, zipCode: '123' });

      expect(response.status).toBe(400);
      expect(addresses.create).not.toHaveBeenCalled();
    });
  });

  describe('PUT', () => {
    it('should update the address', async () => {
      addresses.listOne.mockResolvedValue(makeAddress());

      const response = await request(app)
        .put(`${base}/${IDS.address}`)
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(204);
      expect(addresses.listOne).toHaveBeenCalledWith(IDS.customer, IDS.address);
      expect(addresses.update).toHaveBeenCalledWith(IDS.address, parsedBody);
    });

    it('should answer 404 when the address is not found', async () => {
      addresses.listOne.mockResolvedValue(null);

      const response = await request(app)
        .put(`${base}/${IDS.address}`)
        .set('Authorization', auth)
        .send(body);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Endereço não encontrado');
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .put(`${base}/${IDS.address}`)
        .set('Authorization', auth)
        .send({});

      expect(response.status).toBe(400);
      expect(addresses.update).not.toHaveBeenCalled();
    });
  });

  it('DELETE should delete the address', async () => {
    addresses.listOne.mockResolvedValue(makeAddress());

    const response = await request(app)
      .delete(`${base}/${IDS.address}`)
      .set('Authorization', auth);

    expect(response.status).toBe(204);
    expect(addresses.delete).toHaveBeenCalledWith(IDS.address);
  });
});
