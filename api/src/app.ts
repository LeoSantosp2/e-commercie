import express from 'express';

import categoryRouter from '@/presentation/routes/category.router';
import productRouter from '@/presentation/routes/product.router';

import { errorHandler } from '@/presentation/middlewares/error.handler';

class App {
  public app: express.Application;

  constructor() {
    this.app = express();
    this.middlewares();
    this.routes();
    this.app.use(errorHandler);
  }

  middlewares() {
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  routes() {
    this.app.use('/api/health', (req, res) => res.send({ status: 'ok' }));
    this.app.use('/api', categoryRouter);
    this.app.use('/api', productRouter);
  }
}

export default new App().app;
