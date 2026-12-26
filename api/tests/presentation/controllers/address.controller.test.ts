import { CreateUseCase } from '@/application/use-case/address/create.useCase';
import { DeleteUseCase } from '@/application/use-case/address/delete.useCase';
import { ListAllUseCase } from '@/application/use-case/address/listAll.useCase';
import { UpdateUseCase } from '@/application/use-case/address/update.useCase';
import { AddressController } from '@/presentation/controllers/address.controller';

import { makeRequest, makeResponse } from '../../helpers/express';
import { IDS, makeAddress } from '../../helpers/fixtures';
import { makeUseCase } from '../../helpers/use-case';

const body = {
  address: 'Rua das Flores',
  number: 100,
  neighborhood: 'Centro',
  zipCode: '01001000',
  city: 'São Paulo',
  state: 'SP',
};

describe('AddressController', () => {
  const setup = () => {
    const listAll = makeUseCase<ListAllUseCase>();
    const create = makeUseCase<CreateUseCase>();
    const update = makeUseCase<UpdateUseCase>();
    const remove = makeUseCase<DeleteUseCase>();
    const controller = new AddressController(listAll, create, update, remove);

    return { controller, listAll, create, update, remove };
  };

  it('GET should answer with the addresses of the customer', async () => {
    const { controller, listAll } = setup();
    const addresses = [makeAddress()];
    listAll.execute.mockResolvedValue(addresses);
    const res = makeResponse();

    await controller.GET(
      makeRequest({ params: { customerId: IDS.customer } }),
      res,
    );

    expect(listAll.execute).toHaveBeenCalledWith(IDS.customer);
    expect(res.json).toHaveBeenCalledWith(addresses);
  });

  it('POST should create the address and answer 201', async () => {
    const { controller, create } = setup();
    const res = makeResponse();

    await controller.POST(
      makeRequest({ params: { customerId: IDS.customer }, body }),
      res,
    );

    expect(create.execute).toHaveBeenCalledWith(IDS.customer, body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'success',
      message: 'Endereço criado com sucesso',
    });
  });

  it('PUT should update the address and answer 204', async () => {
    const { controller, update } = setup();
    const res = makeResponse();

    await controller.PUT(
      makeRequest({
        params: { customerId: IDS.customer, addressId: IDS.address },
        body,
      }),
      res,
    );

    expect(update.execute).toHaveBeenCalledWith(
      IDS.customer,
      IDS.address,
      body,
    );
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });

  it('DELETE should delete the address and answer 204', async () => {
    const { controller, remove } = setup();
    const res = makeResponse();

    await controller.DELETE(
      makeRequest({
        params: { customerId: IDS.customer, addressId: IDS.address },
      }),
      res,
    );

    expect(remove.execute).toHaveBeenCalledWith(IDS.customer, IDS.address);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });
});
