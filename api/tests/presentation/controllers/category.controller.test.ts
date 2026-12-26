import { CreateUseCase } from '@/application/use-case/category/create.useCase';
import { DeleteUseCase } from '@/application/use-case/category/delete.useCase';
import { ListAllUseCase } from '@/application/use-case/category/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/category/listOne.useCase';
import { UpdateUseCase } from '@/application/use-case/category/update.useCase';
import { CategoryController } from '@/presentation/controllers/category.controller';

import { makeRequest, makeResponse } from '../../helpers/express';
import { IDS, makeCategory } from '../../helpers/fixtures';
import { makeUseCase } from '../../helpers/use-case';

const body = { name: 'Eletrônicos' };

describe('CategoryController', () => {
  const setup = () => {
    const listAll = makeUseCase<ListAllUseCase>();
    const listOne = makeUseCase<ListOneUseCase>();
    const create = makeUseCase<CreateUseCase>();
    const update = makeUseCase<UpdateUseCase>();
    const remove = makeUseCase<DeleteUseCase>();
    const controller = new CategoryController(
      listAll,
      listOne,
      create,
      update,
      remove,
    );

    return { controller, listAll, listOne, create, update, remove };
  };

  it('GET should answer with every category', async () => {
    const { controller, listAll } = setup();
    const categories = [makeCategory()];
    listAll.execute.mockResolvedValue(categories);
    const res = makeResponse();

    await controller.GET(makeRequest(), res);

    expect(res.json).toHaveBeenCalledWith(categories);
  });

  it('SHOW should answer with the category', async () => {
    const { controller, listOne } = setup();
    const category = makeCategory();
    listOne.execute.mockResolvedValue(category);
    const res = makeResponse();

    await controller.SHOW(makeRequest({ params: { id: IDS.category } }), res);

    expect(listOne.execute).toHaveBeenCalledWith(IDS.category);
    expect(res.json).toHaveBeenCalledWith(category);
  });

  it('POST should create the category and answer 201', async () => {
    const { controller, create } = setup();
    const res = makeResponse();

    await controller.POST(makeRequest({ body }), res);

    expect(create.execute).toHaveBeenCalledWith(body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'success',
      message: 'Categoria criada com sucesso',
    });
  });

  it('PUT should update the category and answer 204', async () => {
    const { controller, update } = setup();
    const res = makeResponse();

    await controller.PUT(
      makeRequest({ params: { id: IDS.category }, body }),
      res,
    );

    expect(update.execute).toHaveBeenCalledWith(IDS.category, body);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });

  it('DELETE should delete the category and answer 204', async () => {
    const { controller, remove } = setup();
    const res = makeResponse();

    await controller.DELETE(makeRequest({ params: { id: IDS.category } }), res);

    expect(remove.execute).toHaveBeenCalledWith(IDS.category);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });
});
