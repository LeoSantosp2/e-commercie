import { CreateUseCase } from '@/application/use-case/customer/create.useCase';
import { DeleteUseCase } from '@/application/use-case/customer/delete.useCase';
import { ListAllUseCase } from '@/application/use-case/customer/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/customer/listOne.useCase';
import { UpdateUseCase } from '@/application/use-case/customer/update.useCase';
import { CustomerController } from '@/presentation/controllers/customer.controller';

import { makeRequest, makeResponse } from '../../helpers/express';
import { IDS, makeCustomer } from '../../helpers/fixtures';
import { makeUseCase } from '../../helpers/use-case';

describe('CustomerController', () => {
  const setup = () => {
    const listAll = makeUseCase<ListAllUseCase>();
    const listOne = makeUseCase<ListOneUseCase>();
    const create = makeUseCase<CreateUseCase>();
    const update = makeUseCase<UpdateUseCase>();
    const remove = makeUseCase<DeleteUseCase>();
    const controller = new CustomerController(
      listAll,
      listOne,
      create,
      update,
      remove,
    );

    return { controller, listAll, listOne, create, update, remove };
  };

  it('GET should answer with every customer', async () => {
    const { controller, listAll } = setup();
    const customers = [makeCustomer()];
    listAll.execute.mockResolvedValue(customers);
    const res = makeResponse();

    await controller.GET(makeRequest(), res);

    expect(res.json).toHaveBeenCalledWith(customers);
  });

  it('SHOW should answer with the customer', async () => {
    const { controller, listOne } = setup();
    const customer = makeCustomer();
    listOne.execute.mockResolvedValue(customer);
    const res = makeResponse();

    await controller.SHOW(makeRequest({ params: { id: IDS.customer } }), res);

    expect(listOne.execute).toHaveBeenCalledWith(IDS.customer);
    expect(res.json).toHaveBeenCalledWith(customer);
  });

  it('POST should create the customer and answer 201', async () => {
    const { controller, create } = setup();
    const body = {
      name: 'Maria',
      email: 'maria@email.com',
      password: 'secret123',
    };
    const res = makeResponse();

    await controller.POST(makeRequest({ body }), res);

    expect(create.execute).toHaveBeenCalledWith(body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'success',
      message: 'Cliente criado com sucesso',
    });
  });

  it('PUT should update the customer and answer 204', async () => {
    const { controller, update } = setup();
    const body = { name: 'Maria Souza' };
    const res = makeResponse();

    await controller.PUT(
      makeRequest({ params: { id: IDS.customer }, body }),
      res,
    );

    expect(update.execute).toHaveBeenCalledWith(IDS.customer, body);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });

  it('DELETE should delete the customer and answer 204', async () => {
    const { controller, remove } = setup();
    const res = makeResponse();

    await controller.DELETE(makeRequest({ params: { id: IDS.customer } }), res);

    expect(remove.execute).toHaveBeenCalledWith(IDS.customer);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });
});
