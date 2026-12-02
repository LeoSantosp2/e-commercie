import express from 'express';
import 'dotenv/config';

class App {
  public app: express.Application;

  constructor() {
    this.app = express();
    this.middlewares();
    this.routes();
  }

  middlewares() {
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  routes() {
    this.app.use('/api/health', (req, res) => res.send({ status: 'ok' }));
  }
}

export default new App().app;
