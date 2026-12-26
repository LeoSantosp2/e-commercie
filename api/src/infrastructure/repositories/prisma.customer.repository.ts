import prisma from '../config/prisma';

import { CustomerRepository } from '@/domain/entities/customer.entity';

const selectCustomer = {
  userId: true,
  cpf: true,
  phoneNumber: true,
  dateOfBirth: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: { name: true, email: true },
  },
  addresses: {
    select: {
      id: true,
      address: true,
      number: true,
      city: true,
      state: true,
      createdAt: true,
      updatedAt: true,
    },
  },
} as const;

export class PrismaCustomerRepository implements CustomerRepository {
  async listAll() {
    const customers = await prisma.customer.findMany({
      select: selectCustomer,
      orderBy: { createdAt: 'desc' },
    });

    return customers.map(({ userId, user, ...rest }) => ({
      id: userId,
      name: user.name,
      email: user.email,
      ...rest,
    }));
  }

  async listOne(id: string) {
    const customer = await prisma.customer.findUnique({
      where: { userId: id },
      select: selectCustomer,
    });

    if (!customer) return null;

    const { userId, user, ...rest } = customer;

    return {
      id: userId,
      name: user.name,
      email: user.email,
      ...rest,
    };
  }
}
