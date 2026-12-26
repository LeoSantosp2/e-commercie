import express from 'express';
import request from 'supertest';

import { createRateLimit } from '@/presentation/middlewares/rate.limit';
import { errorHandler } from '@/presentation/middlewares/error.handler';

const makeApp = () => {
  const app = express();

  app.post('/limited', createRateLimit(), (req, res) => {
    res.sendStatus(204);
  });
  app.post('/other', createRateLimit(), (req, res) => {
    res.sendStatus(204);
  });
  app.use(errorHandler);

  return app;
};

describe('createRateLimit', () => {
  it('should allow 5 attempts and block the 6th with 429', async () => {
    const app = makeApp();

    for (let attempt = 1; attempt <= 5; attempt++) {
      const response = await request(app).post('/limited');

      expect(response.status).toBe(204);
    }

    const blocked = await request(app).post('/limited');

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      status: 'error',
      message: 'Muitas tentativas. Tente novamente em 20 minutos',
    });
    expect(blocked.headers).toHaveProperty('ratelimit-policy');
    expect(blocked.headers).not.toHaveProperty('x-ratelimit-limit');
  });

  it('should keep a separate counter for each limiter', async () => {
    const app = makeApp();

    for (let attempt = 1; attempt <= 6; attempt++) {
      await request(app).post('/limited');
    }

    const response = await request(app).post('/other');

    expect(response.status).toBe(204);
  });
});
