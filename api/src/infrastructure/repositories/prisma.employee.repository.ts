import prisma from '../config/prisma';

import {
  EmployeeRepository,
  CreateEmployeeData,
  UpdateEmployeeData,
} from '@/domain/entities/employee.entity';

import { selectUser, flattenUser } from './prisma.selects';

const selectEmployee = {
  userId: true,
  createdAt: true,
  updatedAt: true,
  user: selectUser,
} as const;

export class PrismaEmployeeRepository implements EmployeeRepository {
  async listAll() {
    const employees = await prisma.employee.findMany({
      select: selectEmployee,
      orderBy: { createdAt: 'desc' },
    });

    return employees.map(flattenUser);
  }

  async listOne(id: string) {
    const employee = await prisma.employee.findUnique({
      where: { userId: id },
      select: selectEmployee,
    });

    return employee ? flattenUser(employee) : null;
  }

  async existsById(id: string) {
    const employee = await prisma.employee.findUnique({
      where: { userId: id },
      select: { userId: true },
    });

    return !!employee;
  }

  async existsByEmail(email: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    return !!user;
  }

  async create({ name, email, passwordHash }: CreateEmployeeData) {
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        employee: { create: {} },
      },
    });
  }

  async update(id: string, { name }: UpdateEmployeeData) {
    await prisma.employee.update({
      where: { userId: id },
      data: {
        user: {
          update: { name },
        },
      },
    });
  }

  async delete(id: string) {
    await prisma.$transaction(async (tx) => {
      await tx.employee.delete({ where: { userId: id } });

      // Se o usuário também for cliente, mantém o usuário
      const customer = await tx.customer.findUnique({
        where: { userId: id },
        select: { userId: true },
      });

      if (!customer) {
        await tx.user.delete({ where: { id } });
      }
    });
  }
}
