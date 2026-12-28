import { CreateUseCase } from '@/application/use-case/product/create.useCase';
import { DeleteUseCase } from '@/application/use-case/product/delete.useCase';
import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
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
    const create = makeUseCase<CreateUseCase>();
    const update = makeUseCase<UpdateUseCase>();
    const remove = makeUseCase<DeleteUseCase>();
    const controller = new ProductController(listAll, create, update, remove);

    return { controller, listAll, create, update, remove };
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

    expect(listAll.execute).toHaveBeenCalledWith(NaN, NaN, {
      categoryId: undefined,
    });
  });

  it('POST should create the product and answer 201', async () => {
    const { controller, create } = setup();
    const res = makeResponse();

    await controller.POST(makeRequest({ body }), res);

    expect(create.execute).toHaveBeenCalledWith(body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'success',
      message: 'Produto criado com sucesso',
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
