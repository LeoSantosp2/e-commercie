import prisma from '../config/prisma';

import {
  CustomerRepository,
  CreateCustomerData,
  UpdateCustomerData,
} from '@/domain/entities/customer.entity';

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
      complement: true,
      neighborhood: true,
      zipCode: true,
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

  async existsById(id: string) {
    const customer = await prisma.customer.findUnique({
      where: { userId: id },
      select: { userId: true },
    });

    return !!customer;
  }

  async existsByEmail(email: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    return !!user;
  }

  async existsByCpf(cpf: string, ignoreCustomerId?: string) {
    const customer = await prisma.customer.findUnique({
      where: { cpf },
      select: { userId: true },
    });

    return !!customer && customer.userId !== ignoreCustomerId;
  }

  async create({
    name,
    email,
    passwordHash,
    cpf,
    phoneNumber,
    dateOfBirth,
  }: CreateCustomerData) {
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        customer: {
          create: {
            cpf: cpf ?? null,
            phoneNumber: phoneNumber ?? null,
            dateOfBirth: dateOfBirth ?? null,
          },
        },
      },
    });
  }

  async update(
    id: string,
    { name, cpf, phoneNumber, dateOfBirth }: UpdateCustomerData,
  ) {
    await prisma.customer.update({
      where: { userId: id },
      data: {
        cpf: cpf ?? null,
        phoneNumber: phoneNumber ?? null,
        dateOfBirth: dateOfBirth ?? null,
        user: {
          update: { name },
        },
      },
    });
  }

  async delete(id: string) {
    await prisma.$transaction(async (tx) => {
      // Os endereços são removidos em cascata junto com o cliente
      await tx.customer.delete({ where: { userId: id } });

      // Se o usuário também for funcionário, mantém o usuário
      const employee = await tx.employee.findUnique({
        where: { userId: id },
        select: { userId: true },
      });

      if (!employee) {
        await tx.user.delete({ where: { id } });
      }
    });
  }
}
