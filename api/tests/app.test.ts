import request from 'supertest';

import app from '@/app';
import prismaClient from '@/infrastructure/config/prisma';

import { asJson } from './helpers/app';
import { IDS, makeImage, makeProduct, makeReview } from './helpers/fixtures';
import { asPrismaMock, mockTransactions } from './helpers/prisma.mock';

// O app inteiro é carregado, mas nenhuma query chega ao banco
jest.mock('@/infrastructure/config/prisma', () =>
  jest.requireActual('./helpers/prisma.mock').prismaMockModule(),
);

const prisma = asPrismaMock(prismaClient);

const ALLOWED_ORIGIN = process.env.CORS_ORIGIN as string;

describe('app', () => {
  beforeEach(() => {
    prisma.$queryRaw.mockResolvedValue([]);
    prisma.review.groupBy.mockResolvedValue([]);
  });

  it('GET /api/health should report the database as connected', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', database: 'connected' });
  });

  it('GET /api/health should still answer 200 when the database is down', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('ECONNREFUSED'));

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', database: 'disconnected' });
  });

  describe('CORS', () => {
    it('should allow the configured origin', async () => {
      const response = await request(app)
        .get('/api/health')
        .set('Origin', ALLOWED_ORIGIN);

      expect(response.headers['access-control-allow-origin']).toBe(
        ALLOWED_ORIGIN,
      );
    });

    it('should not allow other origins', async () => {
      const response = await request(app)
        .get('/api/health')
        .set('Origin', 'http://evil.com');

      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('body parsing', () => {
    it('should answer 400 for malformed JSON', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Content-Type', 'application/json')
        .send('{"refreshToken":');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        status: 'error',
        message: 'JSON malformatado',
      });
    });

    it('should answer 413 for a JSON body over 2MB', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .send({ refreshToken: 'x'.repeat(2 * 1024 * 1024 + 1) });

      expect(response.status).toBe(413);
      expect(response.body.message).toBe(
        'Corpo da requisição excede o limite de 2MB',
      );
    });

    it('should answer 413 for an urlencoded body over 2MB', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .type('form')
        .send(`refreshToken=${'x'.repeat(2 * 1024 * 1024 + 1)}`);

      expect(response.status).toBe(413);
    });
  });

  // O router de produtos é registrado antes do router de imagens
  it('should not let GET /products/:id capture the product images route', async () => {
    const images = [makeImage()];
    prisma.product.findUnique.mockResolvedValue(makeProduct());
    prisma.image.findMany.mockResolvedValue(images);

    const response = await request(app).get(
      `/api/products/${IDS.product}/images`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual(asJson(images));
  });

  // O router de produtos também é registrado antes do router de avaliações
  it('should not let GET /products/:id capture the product reviews route', async () => {
    const { customerName, ...review } = makeReview();
    mockTransactions(prisma);
    prisma.product.findUnique.mockResolvedValue(makeProduct());
    prisma.review.findMany.mockResolvedValue([
      { ...review, customer: { user: { name: customerName } } },
    ]);
    prisma.review.count.mockResolvedValue(1);

    const response = await request(app).get(
      `/api/products/${IDS.product}/reviews?skip=0&limit=10`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [asJson(makeReview())], total: 1 });
  });

  it.each(['put', 'delete'] as const)(
    'should register %s /reviews/:id',
    async (method) => {
      const response = await request(app)[method](`/api/reviews/${IDS.review}`);

      // Sem o router registrado, a resposta seria 404
      expect(response.status).toBe(401);
    },
  );

  it('should not expose the docs outside development', async () => {
    const response = await request(app).get('/api/docs.json');

    expect(response.status).toBe(404);
  });

  it('should answer 404 for a missing upload', async () => {
    const response = await request(app).get('/uploads/missing.jpg');

    expect(response.status).toBe(404);
  });

  it('should expose the docs in development', async () => {
    let devApp: typeof app | undefined;

    jest.isolateModules(() => {
      const actualEnv = jest.requireActual('@/infrastructure/config/env');

      jest.doMock('@/infrastructure/config/env', () => ({
        __esModule: true,
        default: { ...actualEnv.default, NODE_ENV: 'development' },
      }));

      devApp = jest.requireActual('@/app').default;
    });

    const response = await request(devApp!).get('/api/docs.json');

    expect(response.status).toBe(200);
    expect(response.body.openapi).toMatch(/^3\./);
  });
});
