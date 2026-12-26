import request from 'supertest';

import { PrismaEmployeeRepository } from '@/infrastructure/repositories/prisma.employee.repository';
import { PrismaImageRepository } from '@/infrastructure/repositories/prisma.image.repository';
import { PrismaProductRepository } from '@/infrastructure/repositories/prisma.product.repository';
import { DiskImageStorage } from '@/infrastructure/storage/disk.image.storage';
import router from '@/presentation/routes/image.router';

import { asJson, bearer, makeRouterApp } from '../../helpers/app';
import { IDS, makeImage, makeProduct } from '../../helpers/fixtures';

jest.mock('@/infrastructure/repositories/prisma.employee.repository');
jest.mock('@/infrastructure/repositories/prisma.image.repository');
jest.mock('@/infrastructure/repositories/prisma.product.repository');
jest.mock('@/infrastructure/storage/disk.image.storage');

// Multer real (parse do multipart, limite de arquivos, campo e filtro de tipo),
// mas com um storage que descarta o conteúdo em vez de gravar em disco
jest.mock('@/infrastructure/config/multer', () => {
  const multer = jest.requireActual('multer');
  const actual = jest.requireActual('@/infrastructure/config/multer');

  const storage = {
    _handleFile: (
      req: unknown,
      file: { originalname: string; stream: NodeJS.ReadableStream },
      cb: (error: null, info: { filename: string }) => void,
    ) => {
      file.stream.resume();
      file.stream.on('end', () =>
        cb(null, { filename: `stored-${file.originalname}` }),
      );
    },
    _removeFile: (req: unknown, file: unknown, cb: (error: null) => void) =>
      cb(null),
  };

  return {
    ...actual,
    upload: multer({
      storage,
      fileFilter: (
        req: unknown,
        file: { mimetype: string },
        cb: (error: Error | null, accept?: boolean) => void,
      ) =>
        file.mimetype.startsWith('image/')
          ? cb(null, true)
          : cb(
              new (jest.requireActual(
                '@/domain/errors/app.error',
              ).BadRequestError)('Formato de imagem inválido'),
            ),
    }),
  };
});

const employees = jest.mocked(PrismaEmployeeRepository.prototype);
const images = jest.mocked(PrismaImageRepository.prototype);
const products = jest.mocked(PrismaProductRepository.prototype);
const storage = jest.mocked(DiskImageStorage.prototype);

const app = makeRouterApp(router);
const auth = bearer(IDS.employee);
const uploadUrl = `/api/products/${IDS.product}/images`;
const png = Buffer.from('fake-png');

describe('image router', () => {
  beforeEach(() => {
    employees.existsById.mockResolvedValue(true);
  });

  describe('GET /api/products/:productId/images', () => {
    it('should list the images without authentication', async () => {
      const list = [makeImage()];
      products.listOne.mockResolvedValue(makeProduct());
      images.listByProduct.mockResolvedValue(list);

      const response = await request(app).get(uploadUrl);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(asJson(list));
    });

    it('should answer 404 when the product does not exist', async () => {
      products.listOne.mockResolvedValue(null);

      const response = await request(app).get(uploadUrl);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/products/:productId/images', () => {
    it('should register every uploaded image', async () => {
      products.listOne.mockResolvedValue(makeProduct());

      const response = await request(app)
        .post(uploadUrl)
        .set('Authorization', auth)
        .attach('images', png, { filename: 'a.png', contentType: 'image/png' })
        .attach('images', png, { filename: 'b.png', contentType: 'image/png' });

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('Imagens enviadas com sucesso');
      expect(images.createMany).toHaveBeenCalledWith(IDS.product, [
        'stored-a.png',
        'stored-b.png',
      ]);
    });

    it('should answer 400 when no image is sent', async () => {
      const response = await request(app)
        .post(uploadUrl)
        .set('Authorization', auth);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Envie ao menos uma imagem');
    });

    it('should remove the files when the product does not exist', async () => {
      products.listOne.mockResolvedValue(null);

      const response = await request(app)
        .post(uploadUrl)
        .set('Authorization', auth)
        .attach('images', png, { filename: 'a.png', contentType: 'image/png' });

      expect(response.status).toBe(404);
      expect(storage.delete).toHaveBeenCalledWith(['stored-a.png']);
    });

    it('should answer 400 when more than 10 images are sent', async () => {
      let upload = request(app).post(uploadUrl).set('Authorization', auth);

      for (let index = 0; index < 11; index++) {
        upload = upload.attach('images', png, {
          filename: `${index}.png`,
          contentType: 'image/png',
        });
      }

      const response = await upload;

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        status: 'error',
        message: 'Erro no upload do arquivo',
        details: { code: 'LIMIT_UNEXPECTED_FILE', field: 'images' },
      });
      expect(images.createMany).not.toHaveBeenCalled();
    });

    it('should answer 400 for a file outside the images field', async () => {
      const response = await request(app)
        .post(uploadUrl)
        .set('Authorization', auth)
        .attach('photo', png, { filename: 'a.png', contentType: 'image/png' });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual({
        code: 'LIMIT_UNEXPECTED_FILE',
        field: 'photo',
      });
    });

    it('should answer 401 before parsing the upload when not authenticated', async () => {
      const response = await request(app)
        .post(uploadUrl)
        .attach('images', png, { filename: 'a.png', contentType: 'image/png' });

      expect(response.status).toBe(401);
      expect(images.createMany).not.toHaveBeenCalled();
    });
  });

  describe('PUT /api/images/:id', () => {
    it('should update the image', async () => {
      images.listOne.mockResolvedValue(makeImage());

      const response = await request(app)
        .put(`/api/images/${IDS.image}`)
        .set('Authorization', auth)
        .send({ position: 1, isPrimary: true });

      expect(response.status).toBe(204);
      expect(images.update).toHaveBeenCalledWith(IDS.image, {
        position: 1,
        isPrimary: true,
      });
    });

    it('should answer 400 when unsetting the primary image', async () => {
      images.listOne.mockResolvedValue(makeImage({ isPrimary: true }));

      const response = await request(app)
        .put(`/api/images/${IDS.image}`)
        .set('Authorization', auth)
        .send({ position: 0, isPrimary: false });

      expect(response.status).toBe(400);
      expect(images.update).not.toHaveBeenCalled();
    });

    it('should answer 400 for an invalid body', async () => {
      const response = await request(app)
        .put(`/api/images/${IDS.image}`)
        .set('Authorization', auth)
        .send({ position: -1 });

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/images/:id', () => {
    it('should delete the image and its file', async () => {
      images.listOne.mockResolvedValue(makeImage());

      const response = await request(app)
        .delete(`/api/images/${IDS.image}`)
        .set('Authorization', auth);

      expect(response.status).toBe(204);
      expect(images.delete).toHaveBeenCalledWith(IDS.image);
      expect(storage.delete).toHaveBeenCalledWith(['image.jpg']);
    });

    it('should answer 403 when the user is not an employee', async () => {
      employees.existsById.mockResolvedValue(false);

      const response = await request(app)
        .delete(`/api/images/${IDS.image}`)
        .set('Authorization', auth);

      expect(response.status).toBe(403);
      expect(images.delete).not.toHaveBeenCalled();
    });
  });
});
