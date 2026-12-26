import prismaClient from '@/infrastructure/config/prisma';
import { PrismaAddressRepository } from '@/infrastructure/repositories/prisma.address.repository';
import { selectAddress } from '@/infrastructure/repositories/prisma.selects';

import { IDS, makeAddress } from '../../helpers/fixtures';
import { asPrismaMock } from '../../helpers/prisma.mock';

jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('../../helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

const body = {
  address: 'Rua das Flores',
  number: 100,
  neighborhood: 'Centro',
  zipCode: '01001000',
  city: 'São Paulo',
  state: 'SP',
};

describe('PrismaAddressRepository', () => {
  const repository = new PrismaAddressRepository();

  it('listAll should return the addresses of the customer, newest first', async () => {
    const addresses = [makeAddress()];
    prisma.address.findMany.mockResolvedValue(addresses);

    await expect(repository.listAll(IDS.customer)).resolves.toBe(addresses);
    expect(prisma.address.findMany).toHaveBeenCalledWith({
      where: { customerId: IDS.customer },
      select: selectAddress,
      orderBy: { createdAt: 'desc' },
    });
  });

  it('listOne should find the address scoped to the customer', async () => {
    const address = makeAddress();
    prisma.address.findFirst.mockResolvedValue(address);

    await expect(repository.listOne(IDS.customer, IDS.address)).resolves.toBe(
      address,
    );
    expect(prisma.address.findFirst).toHaveBeenCalledWith({
      where: { id: IDS.address, customerId: IDS.customer },
      select: selectAddress,
    });
  });

  it('create should link the address to the customer', async () => {
    await repository.create(IDS.customer, body);

    expect(prisma.address.create).toHaveBeenCalledWith({
      data: { ...body, customerId: IDS.customer },
    });
  });

  it('update should keep the complement when given', async () => {
    await repository.update(IDS.address, { ...body, complement: 'Apto 1' });

    expect(prisma.address.update).toHaveBeenCalledWith({
      where: { id: IDS.address },
      data: { ...body, complement: 'Apto 1' },
    });
  });

  it('update should clear the complement when omitted', async () => {
    await repository.update(IDS.address, body);

    expect(prisma.address.update).toHaveBeenCalledWith({
      where: { id: IDS.address },
      data: { ...body, complement: null },
    });
  });

  it('delete should remove the address by id', async () => {
    await repository.delete(IDS.address);

    expect(prisma.address.delete).toHaveBeenCalledWith({
      where: { id: IDS.address },
    });
  });
});
