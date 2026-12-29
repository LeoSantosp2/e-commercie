// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from '@/services/categories';

import { errorResponse, jsonResponse, mockApi } from '../helpers/api';
import { buildCategory, uuid } from '../helpers/factories';

describe('listCategories', () => {
  it('should sort from the oldest to the newest', async () => {
    const build = (name: string, createdAt: string) =>
      buildCategory({ name, createdAt });
    const { getPaths } = mockApi(() =>
      jsonResponse([
        build('Nova', '2026-03-01T00:00:00.000Z'),
        build('Antiga', '2025-12-31T23:59:59.999Z'),
        build('Do meio', '2026-01-15T10:00:00.000Z'),
      ]),
    );

    const categories = await listCategories();

    expect(getPaths()).toEqual(['/api/categories']);
    expect(categories.map(({ name }) => name)).toEqual([
      'Antiga',
      'Do meio',
      'Nova',
    ]);
  });

  it('should reject when the API fails', async () => {
    mockApi(() => errorResponse(500, 'Erro interno do servidor'));

    await expect(listCategories()).rejects.toMatchObject({ status: 500 });
  });
});

describe('getCategory', () => {
  it('should fetch the category by id', async () => {
    const category = buildCategory({ id: uuid(5) });
    const { getPaths } = mockApi(() => jsonResponse(category));

    await expect(getCategory(uuid(5))).resolves.toEqual(category);
    expect(getPaths()).toEqual([`/api/categories/${uuid(5)}`]);
  });

  it('should escape the id, so that it cannot reach another route', async () => {
    const { getPaths } = mockApi(() =>
      errorResponse(404, 'Categoria não encontrada'),
    );

    await expect(getCategory('../products?x=1')).rejects.toMatchObject({
      status: 404,
    });
    expect(getPaths()).toEqual(['/api/categories/..%2Fproducts%3Fx%3D1']);
  });
});

describe('writes', () => {
  const ID = uuid(5);
  const noContent = () => new Response(null, { status: 204 });
  const created = () =>
    jsonResponse(
      { status: 'success', message: 'Categoria criada com sucesso' },
      201,
    );

  it.each([
    {
      name: 'createCategory',
      run: () => createCategory('Calças', 'access-1'),
      respond: created,
      method: 'POST',
      path: '/api/categories',
      body: { name: 'Calças' },
    },
    {
      name: 'updateCategory',
      run: () => updateCategory(ID, 'Calças', 'access-1'),
      respond: noContent,
      method: 'PUT',
      path: `/api/categories/${ID}`,
      body: { name: 'Calças' },
    },
    {
      name: 'deleteCategory',
      run: () => deleteCategory(ID, 'access-1'),
      respond: noContent,
      method: 'DELETE',
      path: `/api/categories/${ID}`,
      body: undefined,
    },
  ])(
    '$name should send the data with the token',
    async ({ run, respond, method, path, body }) => {
      const { fetchMock, getPaths } = mockApi(respond);

      await expect(run()).resolves.toBeUndefined();

      expect(getPaths()).toEqual([path]);
      const init = fetchMock.mock.calls[0][1];
      expect(init.method).toBe(method);
      expect(init.body && JSON.parse(String(init.body))).toEqual(body);
      expect(new Headers(init.headers).get('Authorization')).toBe(
        'Bearer access-1',
      );
    },
  );

  it('should escape the id, so that it cannot reach another route', async () => {
    const { getPaths } = mockApi(noContent);

    await updateCategory('../products', 'x', 'a');
    await deleteCategory('../products', 'a');

    expect(getPaths()).toEqual([
      '/api/categories/..%2Fproducts',
      '/api/categories/..%2Fproducts',
    ]);
  });

  it('should reject with the message of the API', async () => {
    const message =
      'Não é possível excluir uma categoria que possui produtos vinculados';
    mockApi(() => errorResponse(400, message));

    await expect(deleteCategory(ID, 'a')).rejects.toMatchObject({
      status: 400,
      message,
    });
  });
});
