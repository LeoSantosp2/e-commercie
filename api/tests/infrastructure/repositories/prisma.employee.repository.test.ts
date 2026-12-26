import prismaClient from '@/infrastructure/config/prisma';
import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';
import { selectUser } from '@/infrastructure/repositories/prisma.selects';

import { IDS } from '../../helpers/fixtures';
import { asPrismaMock, mockTransactions } from '../../helpers/prisma.mock';

jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('../../helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

const selectEmployee = {
  userId: true,
  createdAt: true,
  updatedAt: true,
  user: selectUser,
};

const prismaEmployee = {
  userId: IDS.employee,
  user: { name: 'João Souza', email: 'joao@empresa.com' },
};

const flatEmployee = {
  id: IDS.employee,
  name: 'João Souza',
  email: 'joao@empresa.com',
};

describe('PrismaEmployeeRepository', () => {
  const repository = new PrismaEmployeeRepository();

  beforeEach(() => {
    mockTransactions(prisma);
  });

  it('listAll should return the flattened employees, newest first', async () => {
    prisma.employee.findMany.mockResolvedValue([prismaEmployee]);

    await expect(repository.listAll()).resolves.toEqual([flatEmployee]);
    expect(prisma.employee.findMany).toHaveBeenCalledWith({
      select: selectEmployee,
      orderBy: { createdAt: 'desc' },
    });
  });

  describe('listOne', () => {
    it('should return the flattened employee', async () => {
      prisma.employee.findUnique.mockResolvedValue(prismaEmployee);

      await expect(repository.listOne(IDS.employee)).resolves.toEqual(
        flatEmployee,
      );
      expect(prisma.employee.findUnique).toHaveBeenCalledWith({
        where: { userId: IDS.employee },
        select: selectEmployee,
      });
    });

    it('should return null when the employee does not exist', async () => {
      prisma.employee.findUnique.mockResolvedValue(null);

      await expect(repository.listOne(IDS.employee)).resolves.toBeNull();
    });
  });

  it.each([
    [{ userId: IDS.employee }, true],
    [null, false],
  ])('existsById should map %p to %p', async (found, expected) => {
    prisma.employee.findUnique.mockResolvedValue(found);

    await expect(repository.existsById(IDS.employee)).resolves.toBe(expected);
    expect(prisma.employee.findUnique).toHaveBeenCalledWith({
      where: { userId: IDS.employee },
      select: { userId: true },
    });
  });

  it.each([
    [{ id: IDS.user }, true],
    [null, false],
  ])('existsByEmail should map %p to %p', async (found, expected) => {
    prisma.user.findUnique.mockResolvedValue(found);

    await expect(repository.existsByEmail('joao@empresa.com')).resolves.toBe(
      expected,
    );
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'joao@empresa.com' },
      select: { id: true },
    });
  });

  it('create should create the user with the employee profile', async () => {
    await repository.create({
      name: 'João Souza',
      email: 'joao@empresa.com',
      passwordHash: 'hash',
    });

    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        name: 'João Souza',
        email: 'joao@empresa.com',
        passwordHash: 'hash',
        employee: { create: {} },
      },
    });
  });

  it('update should update the user name', async () => {
    await repository.update(IDS.employee, { name: 'João Pereira' });

    expect(prisma.employee.update).toHaveBeenCalledWith({
      where: { userId: IDS.employee },
      data: { user: { update: { name: 'João Pereira' } } },
    });
  });

  describe('delete', () => {
    it('should delete the employee and the user when it is not a customer', async () => {
      prisma.customer.findUnique.mockResolvedValue(null);

      await repository.delete(IDS.employee);

      expect(prisma.employee.delete).toHaveBeenCalledWith({
        where: { userId: IDS.employee },
      });
      expect(prisma.customer.findUnique).toHaveBeenCalledWith({
        where: { userId: IDS.employee },
        select: { userId: true },
      });
      expect(prisma.user.delete).toHaveBeenCalledWith({
        where: { id: IDS.employee },
      });
    });

    it('should keep the user when it is also a customer', async () => {
      prisma.customer.findUnique.mockResolvedValue({ userId: IDS.employee });

      await repository.delete(IDS.employee);

      expect(prisma.employee.delete).toHaveBeenCalled();
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });
  });
});
