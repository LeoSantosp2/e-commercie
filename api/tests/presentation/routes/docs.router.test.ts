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

  it('GET /api/docs/ should serve the Swagger UI pointing to docs.json', async () => {
    const page = await request(app).get('/api/docs/');

    expect(page.status).toBe(200);
    expect(page.headers['content-type']).toMatch(/text\/html/);

    const init = await request(app).get('/api/docs/swagger-ui-init.js');

    expect(init.status).toBe(200);
    expect(init.text).toContain('/api/docs.json');
  });
});
