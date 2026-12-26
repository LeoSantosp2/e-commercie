import prisma from '../config/prisma';

import {
  AddressRepository,
  AddressData,
} from '@/domain/entities/address.entity';

const selectAddress = {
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
} as const;

export class PrismaAddressRepository implements AddressRepository {
  async listAll(customerId: string) {
    return await prisma.address.findMany({
      where: { customerId },
      select: selectAddress,
      orderBy: { createdAt: 'desc' },
    });
  }

  async listOne(customerId: string, id: string) {
    return await prisma.address.findFirst({
      where: { id, customerId },
      select: selectAddress,
    });
  }

  async create(customerId: string, newAddress: AddressData) {
    await prisma.address.create({ data: { ...newAddress, customerId } });
  }

  async update(id: string, { complement, ...address }: AddressData) {
    await prisma.address.update({
      where: { id },
      data: { ...address, complement: complement ?? null },
    });
  }

  async delete(id: string) {
    await prisma.address.delete({ where: { id } });
  }
}
