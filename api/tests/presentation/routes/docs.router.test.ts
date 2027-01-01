import request from 'supertest';

import router from '@/presentation/routes/docs.router';

import { makeRouterApp } from '../../helpers/app';

const app = makeRouterApp(router);

describe('docs router', () => {
  it('GET /api/docs.json should return the OpenAPI document', async () => {
    const response = await request(app).get('/api/docs.json');

    expect(response.status).toBe(200);
    expect(response.body.openapi).toMatch(/^3\./);
    expect(response.body.paths).toEqual(expect.any(Object));
    expect(Object.keys(response.body.paths).length).toBeGreaterThan(0);
  });

  it('GET /api/docs.json should document the stocks of a product', async () => {
    const response = await request(app).get('/api/docs.json');
    const { ProductBody, Product, Stock } = response.body.components.schemas;

    expect(ProductBody.required).toContain('stocks');
    expect(Product.required).toContain('stocks');
    expect(Product.properties.stocks.items).toEqual({
      $ref: '#/components/schemas/Stock',
    });
    expect(Stock.properties.size.enum).toEqual(['P', 'M', 'G', 'GG']);
  });

  it('GET /api/docs.json should document the id of a created product', async () => {
    const response = await request(app).get('/api/docs.json');
    const created = response.body.paths['/products'].post.responses['201'];

    expect(created.content['application/json'].schema).toEqual({
      allOf: [
        { $ref: '#/components/schemas/SuccessMessage' },
        {
          type: 'object',
          properties: {
            id: expect.objectContaining({ type: 'string', format: 'uuid' }),
          },
          required: ['id'],
        },
      ],
    });
  });

  it('GET /api/docs.json should document the ratings of a product', async () => {
    const response = await request(app).get('/api/docs.json');
    const { Product, ProductBody } = response.body.components.schemas;

    expect(Product.required).toEqual(
      expect.arrayContaining(['averageRating', 'reviewCount']),
    );
    expect(Product.properties.averageRating).toMatchObject({
      type: 'number',
      nullable: true,
    });
    expect(Product.properties.reviewCount).toMatchObject({ type: 'integer' });
    // São calculados na leitura, nunca enviados pelo cliente
    expect(ProductBody.properties).not.toHaveProperty('averageRating');
    expect(ProductBody.properties).not.toHaveProperty('reviewCount');
  });

  it('GET /api/docs.json should document the review routes', async () => {
    const response = await request(app).get('/api/docs.json');
    const byProduct = response.body.paths['/products/{productId}/reviews'];
    const byId = response.body.paths['/reviews/{id}'];

    expect(Object.keys(byProduct).sort()).toEqual(['get', 'post']);
    expect(Object.keys(byId).sort()).toEqual(['delete', 'put']);

    // Somente a listagem é pública
    expect(byProduct.get.security).toBeUndefined();
    for (const route of [byProduct.post, byId.put, byId.delete]) {
      expect(route.security).toHaveLength(1);
    }

    expect(Object.keys(byProduct.get.responses)).toEqual(['200', '400', '404']);
    expect(Object.keys(byProduct.post.responses)).toEqual([
      '201',
      '400',
      '401',
      '403',
      '404',
      '409',
    ]);
  });

  it('GET /api/docs.json should document the review schemas', async () => {
    const response = await request(app).get('/api/docs.json');
    const { Review, ReviewBody } = response.body.components.schemas;

    expect(ReviewBody.required).toEqual(['rating']);
    expect(ReviewBody.properties.rating).toMatchObject({
      type: 'integer',
      minimum: 1,
      maximum: 5,
    });
    expect(ReviewBody.properties.comment).toMatchObject({
      type: 'string',
      maxLength: 1000,
    });
    expect(Object.keys(Review.properties).sort()).toEqual([
      'comment',
      'createdAt',
      'customerId',
      'customerName',
      'id',
      'productId',
      'rating',
      'updatedAt',
    ]);
  });

  it('GET /api/docs/ should serve the Swagger UI pointing to docs.json', async () => {
    const page = await request(app).get('/api/docs/');

    expect(page.status).toBe(200);
    expect(page.headers['content-type']).toMatch(/text\/html/);

    const init = await request(app).get('/api/docs/swagger-ui-init.js');

    expect(init.status).toBe(200);
    expect(init.text).toContain('/api/docs.json');
  });
});
