import prisma from '../config/prisma';

import {
  AddressRepository,
  AddressData,
} from '@/domain/entities/address.entity';

export class PrismaAddressRepository implements AddressRepository {
  async create(customerId: string, newAddress: AddressData) {
    await prisma.address.create({ data: { ...newAddress, customerId } });
  }
}
