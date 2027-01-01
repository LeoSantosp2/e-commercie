import express from 'express';
import cors from 'cors';

import categoryRouter from '@/presentation/routes/category.router';
import productRouter from '@/presentation/routes/product.router';
import imageRouter from '@/presentation/routes/image.router';
import reviewRouter from '@/presentation/routes/review.router';
import customerRouter from '@/presentation/routes/customer.router';
import addressRouter from '@/presentation/routes/address.router';
import employeeRouter from '@/presentation/routes/employee.router';
import authRouter from '@/presentation/routes/auth.router';
import docsRouter from '@/presentation/routes/docs.router';

import env from '@/infrastructure/config/env';
import { isDatabaseConnected } from '@/infrastructure/config/database.health';
import { UPLOADS_DIR } from '@/infrastructure/config/multer';

import { errorHandler } from '@/presentation/middlewares/error.handler';

// Tamanho máximo do body em JSON e urlencoded (uploads usam o limite do multer)
const BODY_LIMIT = '2mb';

class App {
  public app: express.Application;

  constructor() {
    this.app = express();
    this.middlewares();
    this.routes();
    this.app.use(errorHandler);
  }

  middlewares() {
    this.app.use(cors({ origin: env.CORS_ORIGIN }));
    this.app.use(express.json({ limit: BODY_LIMIT }));
    this.app.use(express.urlencoded({ extended: true, limit: BODY_LIMIT }));
  }

  routes() {
    // O banco é apenas informativo: a rota responde 200 mesmo sem conexão
    this.app.use('/api/health', async (req, res) => {
      const connected = await isDatabaseConnected();

      res.send({
        status: 'ok',
        database: connected ? 'connected' : 'disconnected',
      });
    });

    // Documentação disponível somente em ambiente de desenvolvimento
    if (env.NODE_ENV === 'development') {
      this.app.use('/api', docsRouter);
    }

    this.app.use('/api', categoryRouter);
    this.app.use('/api', productRouter);
    this.app.use('/api', imageRouter);
    this.app.use('/api', reviewRouter);
    this.app.use('/api', customerRouter);
    this.app.use('/api', addressRouter);
    this.app.use('/api', employeeRouter);
    this.app.use('/api', authRouter);
    this.app.use('/uploads', express.static(UPLOADS_DIR));
  }
}

export default new App().app;
