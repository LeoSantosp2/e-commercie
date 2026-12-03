import { rm } from 'node:fs/promises';
import path from 'node:path';

import { UPLOADS_DIR } from '../config/multer';

import { ImageStorage } from '@/domain/entities/image.entity';

export class DiskImageStorage implements ImageStorage {
  // Uma falha aqui só deixa um arquivo órfão, então não derruba a requisição
  async delete(storageKeys: string[]) {
    await Promise.all(
      storageKeys.map(async (storageKey) => {
        try {
          await rm(path.join(UPLOADS_DIR, storageKey), { force: true });
        } catch (error) {
          console.error(`Erro ao remover o arquivo ${storageKey}`, error);
        }
      }),
    );
  }
}
