import prisma from '../config/prisma';
import { Prisma } from '../../generated/prisma/client';

import { ImageRepository, ImageData } from '@/domain/entities/image.entity';

const orderBy: Prisma.ImageOrderByWithRelationInput[] = [
  { position: 'asc' },
  { id: 'asc' },
];

// Serializa as alterações nas imagens de um mesmo produto, evitando posições
// repetidas ou duas imagens principais em requisições simultâneas
const lockProduct = (tx: Prisma.TransactionClient, productId: string) =>
  tx.$queryRaw`SELECT id FROM products WHERE id = ${productId} FOR UPDATE`;

export class PrismaImageRepository implements ImageRepository {
  async listByProduct(productId: string) {
    return await prisma.image.findMany({ where: { productId }, orderBy });
  }

  async listOne(id: string) {
    return await prisma.image.findUnique({ where: { id } });
  }

  async createMany(productId: string, storageKeys: string[]) {
    await prisma.$transaction(async (tx) => {
      await lockProduct(tx, productId);

      const last = await tx.image.findFirst({
        where: { productId },
        orderBy: { position: 'desc' },
      });
      const firstPosition = last ? last.position + 1 : 0;

      await tx.image.createMany({
        data: storageKeys.map((storageKey, index) => ({
          storageKey,
          productId,
          position: firstPosition + index,
          isPrimary: !last && index === 0,
        })),
      });
    });
  }

  async update(id: string, { position, isPrimary }: ImageData) {
    await prisma.$transaction(async (tx) => {
      const { productId } = await tx.image.findUniqueOrThrow({ where: { id } });

      await lockProduct(tx, productId);

      const images = await tx.image.findMany({ where: { productId }, orderBy });
      const ids = images.map((image) => image.id).filter((item) => item !== id);

      ids.splice(position, 0, id);

      for (const image of images) {
        const data = {
          position: ids.indexOf(image.id),
          isPrimary: isPrimary ? image.id === id : image.isPrimary,
        };

        if (
          data.position !== image.position ||
          data.isPrimary !== image.isPrimary
        ) {
          await tx.image.update({ data, where: { id: image.id } });
        }
      }
    });
  }

  async delete(id: string) {
    await prisma.$transaction(async (tx) => {
      const { productId } = await tx.image.findUniqueOrThrow({ where: { id } });

      await lockProduct(tx, productId);

      const deleted = await tx.image.delete({ where: { id } });

      if (!deleted.isPrimary) return;

      const next = await tx.image.findFirst({ where: { productId }, orderBy });

      if (next) {
        await tx.image.update({
          data: { isPrimary: true },
          where: { id: next.id },
        });
      }
    });
  }
}
