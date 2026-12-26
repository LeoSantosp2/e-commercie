import prismaClient from '@/infrastructure/config/prisma';
import { PrismaCustomerRepository } from '@/infrastructure/repositories/prisma.customer.repository';
import {
  selectAddress,
  selectUser,
} from '@/infrastructure/repositories/prisma.selects';

import { IDS } from '../../helpers/fixtures';
import { asPrismaMock, mockTransactions } from '../../helpers/prisma.mock';

jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('../../helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

const selectCustomer = {
  userId: true,
  cpf: true,
  phoneNumber: true,
  dateOfBirth: true,
  createdAt: true,
  updatedAt: true,
  user: selectUser,
  addresses: { select: selectAddress },
};

const dateOfBirth = new Date('1990-05-20T00:00:00.000Z');

const prismaCustomer = {
  userId: IDS.customer,
  cpf: '52998224725',
  phoneNumber: null,
  dateOfBirth: null,
  addresses: [],
  user: { name: 'Maria Silva', email: 'maria@email.com' },
};

const flatCustomer = {
  id: IDS.customer,
  name: 'Maria Silva',
  email: 'maria@email.com',
  cpf: '52998224725',
  phoneNumber: null,
  dateOfBirth: null,
  addresses: [],
};

describe('PrismaCustomerRepository', () => {
  const repository = new PrismaCustomerRepository();

  beforeEach(() => {
    mockTransactions(prisma);
  });

  it('listAll should return the flattened customers, newest first', async () => {
    prisma.customer.findMany.mockResolvedValue([prismaCustomer]);

    await expect(repository.listAll()).resolves.toEqual([flatCustomer]);
    expect(prisma.customer.findMany).toHaveBeenCalledWith({
      select: selectCustomer,
      orderBy: { createdAt: 'desc' },
    });
  });

  describe('listOne', () => {
    it('should return the flattened customer', async () => {
      prisma.customer.findUnique.mockResolvedValue(prismaCustomer);

      await expect(repository.listOne(IDS.customer)).resolves.toEqual(
        flatCustomer,
      );
      expect(prisma.customer.findUnique).toHaveBeenCalledWith({
        where: { userId: IDS.customer },
        select: selectCustomer,
      });
    });

    it('should return null when the customer does not exist', async () => {
      prisma.customer.findUnique.mockResolvedValue(null);

      await expect(repository.listOne(IDS.customer)).resolves.toBeNull();
    });
  });

  it.each([
    [{ userId: IDS.customer }, true],
    [null, false],
  ])('existsById should map %p to %p', async (found, expected) => {
    prisma.customer.findUnique.mockResolvedValue(found);

    await expect(repository.existsById(IDS.customer)).resolves.toBe(expected);
    expect(prisma.customer.findUnique).toHaveBeenCalledWith({
      where: { userId: IDS.customer },
      select: { userId: true },
    });
  });

  it.each([
    [{ id: IDS.user }, true],
    [null, false],
  ])('existsByEmail should map %p to %p', async (found, expected) => {
    prisma.user.findUnique.mockResolvedValue(found);

    await expect(repository.existsByEmail('maria@email.com')).resolves.toBe(
      expected,
    );
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'maria@email.com' },
      select: { id: true },
    });
  });

  describe('existsByCpf', () => {
    it('should return true when another customer has the CPF', async () => {
      prisma.customer.findUnique.mockResolvedValue({ userId: 'other' });

      await expect(
        repository.existsByCpf('52998224725', IDS.customer),
      ).resolves.toBe(true);
      expect(prisma.customer.findUnique).toHaveBeenCalledWith({
        where: { cpf: '52998224725' },
        select: { userId: true },
      });
    });

    it('should return true when there is no customer to ignore', async () => {
      prisma.customer.findUnique.mockResolvedValue({ userId: IDS.customer });

      await expect(repository.existsByCpf('52998224725')).resolves.toBe(true);
    });

    it('should return false when the CPF belongs to the ignored customer', async () => {
      prisma.customer.findUnique.mockResolvedValue({ userId: IDS.customer });

      await expect(
        repository.existsByCpf('52998224725', IDS.customer),
      ).resolves.toBe(false);
    });

    it('should return false when nobody has the CPF', async () => {
      prisma.customer.findUnique.mockResolvedValue(null);

      await expect(repository.existsByCpf('52998224725')).resolves.toBe(false);
    });
  });

  describe('create', () => {
    it('should create the user with the customer profile', async () => {
      await repository.create({
        name: 'Maria Silva',
        email: 'maria@email.com',
        passwordHash: 'hash',
        cpf: '52998224725',
        phoneNumber: '11987654321',
        dateOfBirth,
      });

      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          name: 'Maria Silva',
          email: 'maria@email.com',
          passwordHash: 'hash',
          customer: {
            create: {
              cpf: '52998224725',
              phoneNumber: '11987654321',
              dateOfBirth,
            },
          },
        },
      });
    });

    it('should store null for the omitted optional fields', async () => {
      await repository.create({
        name: 'Maria Silva',
        email: 'maria@email.com',
        passwordHash: 'hash',
      });

      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          name: 'Maria Silva',
          email: 'maria@email.com',
          passwordHash: 'hash',
          customer: {
            create: { cpf: null, phoneNumber: null, dateOfBirth: null },
          },
        },
      });
    });
  });

  describe('update', () => {
    it('should update the profile and the user name', async () => {
      await repository.update(IDS.customer, {
        name: 'Maria Souza',
        cpf: '52998224725',
        phoneNumber: '11987654321',
        dateOfBirth,
      });

      expect(prisma.customer.update).toHaveBeenCalledWith({
        where: { userId: IDS.customer },
        data: {
          cpf: '52998224725',
          phoneNumber: '11987654321',
          dateOfBirth,
          user: { update: { name: 'Maria Souza' } },
        },
      });
    });

    it('should clear the omitted optional fields', async () => {
      await repository.update(IDS.customer, { name: 'Maria Souza' });

      expect(prisma.customer.update).toHaveBeenCalledWith({
        where: { userId: IDS.customer },
        data: {
          cpf: null,
          phoneNumber: null,
          dateOfBirth: null,
          user: { update: { name: 'Maria Souza' } },
        },
      });
    });
  });

  describe('delete', () => {
    it('should delete the customer and the user when it is not an employee', async () => {
      prisma.employee.findUnique.mockResolvedValue(null);

      await repository.delete(IDS.customer);

      expect(prisma.customer.delete).toHaveBeenCalledWith({
        where: { userId: IDS.customer },
      });
      expect(prisma.employee.findUnique).toHaveBeenCalledWith({
        where: { userId: IDS.customer },
        select: { userId: true },
      });
      expect(prisma.user.delete).toHaveBeenCalledWith({
        where: { id: IDS.customer },
      });
    });

    it('should keep the user when it is also an employee', async () => {
      prisma.employee.findUnique.mockResolvedValue({ userId: IDS.customer });

      await repository.delete(IDS.customer);

      expect(prisma.customer.delete).toHaveBeenCalled();
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });
  });
});
