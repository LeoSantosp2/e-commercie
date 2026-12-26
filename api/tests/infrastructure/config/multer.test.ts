import path from 'node:path';
import multer from 'multer';

import { UPLOADS_DIR, upload } from '@/infrastructure/config/multer';
import { BadRequestError } from '@/domain/errors/app.error';

// Captura as opções passadas ao multer para testar filename e fileFilter
// sem precisar gravar arquivos em disco
jest.mock('multer', () => {
  const multerMock = jest.fn((options: unknown) => ({ options }));

  return Object.assign(multerMock, {
    diskStorage: jest.fn((options: unknown) => ({ storageOptions: options })),
  });
});

jest.mock('node:crypto', () => ({
  ...jest.requireActual('node:crypto'),
  randomUUID: () => 'generated-uuid',
}));

type Callback = (error: Error | null, value?: unknown) => void;

interface MulterOptions {
  storage: {
    storageOptions: {
      destination: string;
      filename: (req: unknown, file: unknown, cb: Callback) => void;
    };
  };
  limits: { fileSize: number };
  fileFilter: (req: unknown, file: unknown, cb: Callback) => void;
}

const { options } = upload as unknown as { options: MulterOptions };

// Capturado no carregamento: o clearMocks limpa as chamadas antes de cada teste
const diskStorageCalls = [...(multer.diskStorage as jest.Mock).mock.calls];

describe('multer config', () => {
  it('should save uploads in the uploads folder of the project', () => {
    expect(UPLOADS_DIR).toBe(path.resolve(process.cwd(), 'uploads'));
    expect(diskStorageCalls).toEqual([
      [expect.objectContaining({ destination: UPLOADS_DIR })],
    ]);
  });

  it('should limit files to 5MB', () => {
    expect(options.limits).toEqual({ fileSize: 5 * 1024 * 1024 });
  });

  it.each([
    ['image/jpeg', '.jpg'],
    ['image/png', '.png'],
    ['image/webp', '.webp'],
  ])(
    'should name %s files with a random UUID and %s',
    (mimetype, extension) => {
      const cb = jest.fn();

      options.storage.storageOptions.filename(
        {},
        { mimetype, originalname: 'evil.php' },
        cb,
      );

      expect(cb).toHaveBeenCalledWith(null, `generated-uuid${extension}`);
    },
  );

  it.each(['image/jpeg', 'image/png', 'image/webp'])(
    'should accept %s files',
    (mimetype) => {
      const cb = jest.fn();

      options.fileFilter({}, { mimetype }, cb);

      expect(cb).toHaveBeenCalledWith(null, true);
    },
  );

  it.each(['image/gif', 'application/pdf', 'text/plain'])(
    'should reject %s files with BadRequestError',
    (mimetype) => {
      const cb = jest.fn();

      options.fileFilter({}, { mimetype }, cb);

      expect(cb).toHaveBeenCalledWith(
        new BadRequestError(
          'Formato de imagem inválido. Use JPEG, PNG ou WebP',
        ),
      );
      expect(cb.mock.calls[0][0]).toBeInstanceOf(BadRequestError);
    },
  );
});
