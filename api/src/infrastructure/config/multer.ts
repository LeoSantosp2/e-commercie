import { randomUUID } from 'node:crypto';
import path from 'node:path';
import multer from 'multer';

import { BadRequestError } from '@/domain/errors/app.error';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

// A extensão vem do mimetype aceito, nunca do nome enviado pelo cliente
const EXTENSIONS = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => {
    cb(null, `${randomUUID()}${EXTENSIONS.get(file.mimetype)}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (!EXTENSIONS.has(file.mimetype)) {
      return cb(
        new BadRequestError(
          'Formato de imagem inválido. Use JPEG, PNG ou WebP',
        ),
      );
    }

    return cb(null, true);
  },
});
