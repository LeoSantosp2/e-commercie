import { CreateUseCase } from '@/application/use-case/product/create.useCase';
import { DeleteUseCase } from '@/application/use-case/product/delete.useCase';
import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/product/listOne.useCase';
import { UpdateUseCase } from '@/application/use-case/product/update.useCase';
import { ProductController } from '@/presentation/controllers/product.controller';

import { makeRequest, makeResponse } from '../../helpers/express';
import { IDS, makeProduct } from '../../helpers/fixtures';
import { makeUseCase } from '../../helpers/use-case';

const body = {
  name: 'Notebook',
  description: 'Notebook com 16GB de RAM',
  price: 499990,
  categoryId: IDS.category,
  stocks: [
    { size: 'P' as const, quantity: 10 },
    { size: 'GG' as const, quantity: 0 },
  ],
};

describe('ProductController', () => {
  const setup = () => {
    const listAll = makeUseCase<ListAllUseCase>();
    const listOne = makeUseCase<ListOneUseCase>();
    const create = makeUseCase<CreateUseCase>();
    const update = makeUseCase<UpdateUseCase>();
    const remove = makeUseCase<DeleteUseCase>();
    const controller = new ProductController(
      listAll,
      listOne,
      create,
      update,
      remove,
    );

    return { controller, listAll, listOne, create, update, remove };
  };

  it('GET should convert the query and answer with the page', async () => {
    const { controller, listAll } = setup();
    const page = { data: [makeProduct()], total: 1 };
    listAll.execute.mockResolvedValue(page);
    const res = makeResponse();

    await controller.GET(
      makeRequest({
        query: { skip: '10', limit: '5', categoryId: IDS.category },
      }),
      res,
    );

    expect(listAll.execute).toHaveBeenCalledWith(10, 5, {
      categoryId: IDS.category,
    });
    expect(res.json).toHaveBeenCalledWith(page);
  });

  it('GET should forward NaN when skip and limit are missing', async () => {
    const { controller, listAll } = setup();

    await controller.GET(makeRequest(), makeResponse());

    // toHaveBeenCalledWith ignora chaves undefined; toStrictEqual não
    expect(listAll.execute.mock.calls).toStrictEqual([
      [
        NaN,
        NaN,
        {
          categoryId: undefined,
          size: undefined,
          minPrice: undefined,
          maxPrice: undefined,
          name: undefined,
        },
      ],
    ]);
  });

  it('GET should forward the size and convert the prices to numbers', async () => {
    const { controller, listAll } = setup();

    await controller.GET(
      makeRequest({
        query: {
          skip: '0',
          limit: '10',
          categoryId: IDS.category,
          size: 'GG',
          minPrice: '0',
          maxPrice: '20000',
        },
      }),
      makeResponse(),
    );

    expect(listAll.execute.mock.calls).toStrictEqual([
      [
        0,
        10,
        {
          categoryId: IDS.category,
          size: 'GG',
          minPrice: 0,
          maxPrice: 20000,
          name: undefined,
        },
      ],
    ]);
  });

  it('GET should forward an empty size instead of ignoring it', async () => {
    const { controller, listAll } = setup();

    await controller.GET(
      makeRequest({ query: { skip: '0', limit: '10', size: '' } }),
      makeResponse(),
    );

    expect(listAll.execute.mock.calls[0]?.[2]).toHaveProperty('size', '');
  });

  describe.each([
    ['minPrice', 'maxPrice'],
    ['maxPrice', 'minPrice'],
  ])('GET with an invalid %s', (field, other) => {
    it.each([
      [''],
      [' '],
      ['abc'],
      ['-1'],
      ['1.5'],
      ['1e3'],
      ['0x10'],
      [['100', '200']],
      [['100']],
    ])('should forward NaN for %j', async (value) => {
      const { controller, listAll } = setup();

      await controller.GET(
        makeRequest({ query: { skip: '0', limit: '10', [field]: value } }),
        makeResponse(),
      );

      expect(listAll.execute.mock.calls).toStrictEqual([
        [
          0,
          10,
          {
            categoryId: undefined,
            size: undefined,
            [field]: NaN,
            [other]: undefined,
            name: undefined,
          },
        ],
      ]);
    });
  });

  it.each([
    ['camisa', 'camisa'],
    ['  Camisa Polo  ', 'Camisa Polo'],
    ['50%_a\\b', '50%_a\\b'],
    ['', ''],
    ['   ', ''],
    [['a', 'b'], ''],
    [['a'], ''],
  ])('GET should convert the name %j to %j', async (value, name) => {
    const { controller, listAll } = setup();

    await controller.GET(
      makeRequest({ query: { skip: '0', limit: '10', name: value } }),
      makeResponse(),
    );

    expect(listAll.execute.mock.calls).toStrictEqual([
      [
        0,
        10,
        {
          categoryId: undefined,
          size: undefined,
          minPrice: undefined,
          maxPrice: undefined,
          name,
        },
      ],
    ]);
  });

  it('SHOW should answer with the product', async () => {
    const { controller, listOne } = setup();
    const product = makeProduct();
    listOne.execute.mockResolvedValue(product);
    const res = makeResponse();

    await controller.SHOW(makeRequest({ params: { id: IDS.product } }), res);

    expect(listOne.execute).toHaveBeenCalledWith(IDS.product);
    expect(res.json).toHaveBeenCalledWith(product);
  });

  it('POST should create the product and answer 201 with its id', async () => {
    const { controller, create } = setup();
    create.execute.mockResolvedValue(IDS.product);
    const res = makeResponse();

    await controller.POST(makeRequest({ body }), res);

    expect(create.execute).toHaveBeenCalledWith(body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'success',
      message: 'Produto criado com sucesso',
      id: IDS.product,
    });
  });

  it('PUT should update the product and answer 204', async () => {
    const { controller, update } = setup();
    const res = makeResponse();

    await controller.PUT(
      makeRequest({ params: { id: IDS.product }, body }),
      res,
    );

    expect(update.execute).toHaveBeenCalledWith(IDS.product, body);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });

  it('DELETE should delete the product and answer 204', async () => {
    const { controller, remove } = setup();
    const res = makeResponse();

    await controller.DELETE(makeRequest({ params: { id: IDS.product } }), res);

    expect(remove.execute).toHaveBeenCalledWith(IDS.product);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });
});
