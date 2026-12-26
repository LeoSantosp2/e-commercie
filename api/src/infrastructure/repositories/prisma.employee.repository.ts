import prisma from '../config/prisma';

import {
  EmployeeRepository,
  CreateEmployeeData,
  UpdateEmployeeData,
} from '@/domain/entities/employee.entity';

const selectEmployee = {
  userId: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: { name: true, email: true },
  },
} as const;

export class PrismaEmployeeRepository implements EmployeeRepository {
  async listAll() {
    const employees = await prisma.employee.findMany({
      select: selectEmployee,
      orderBy: { createdAt: 'desc' },
    });

    return employees.map(({ userId, user, ...rest }) => ({
      id: userId,
      name: user.name,
      email: user.email,
      ...rest,
    }));
  }

  async listOne(id: string) {
    const employee = await prisma.employee.findUnique({
      where: { userId: id },
      select: selectEmployee,
    });

    if (!employee) return null;

    const { userId, user, ...rest } = employee;

    return {
      id: userId,
      name: user.name,
      email: user.email,
      ...rest,
    };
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
}
