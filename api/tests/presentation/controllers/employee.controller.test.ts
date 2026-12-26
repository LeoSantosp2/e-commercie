import { CreateUseCase } from '@/application/use-case/employee/create.useCase';
import { DeleteUseCase } from '@/application/use-case/employee/delete.useCase';
import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/employee/listOne.useCase';
import { UpdateUseCase } from '@/application/use-case/employee/update.useCase';
import { EmployeeController } from '@/presentation/controllers/employee.controller';

import { makeRequest, makeResponse } from '../../helpers/express';
import { IDS, makeEmployee } from '../../helpers/fixtures';
import { makeUseCase } from '../../helpers/use-case';

describe('EmployeeController', () => {
  const setup = () => {
    const listAll = makeUseCase<ListAllUseCase>();
    const listOne = makeUseCase<ListOneUseCase>();
    const create = makeUseCase<CreateUseCase>();
    const update = makeUseCase<UpdateUseCase>();
    const remove = makeUseCase<DeleteUseCase>();
    const controller = new EmployeeController(
      listAll,
      listOne,
      create,
      update,
      remove,
    );

    return { controller, listAll, listOne, create, update, remove };
  };

  it('GET should answer with every employee', async () => {
    const { controller, listAll } = setup();
    const employees = [makeEmployee()];
    listAll.execute.mockResolvedValue(employees);
    const res = makeResponse();

    await controller.GET(makeRequest(), res);

    expect(res.json).toHaveBeenCalledWith(employees);
  });

  it('SHOW should answer with the employee', async () => {
    const { controller, listOne } = setup();
    const employee = makeEmployee();
    listOne.execute.mockResolvedValue(employee);
    const res = makeResponse();

    await controller.SHOW(makeRequest({ params: { id: IDS.employee } }), res);

    expect(listOne.execute).toHaveBeenCalledWith(IDS.employee);
    expect(res.json).toHaveBeenCalledWith(employee);
  });

  it('POST should create the employee and answer 201', async () => {
    const { controller, create } = setup();
    const body = {
      name: 'João',
      email: 'joao@empresa.com',
      password: 'secret123',
    };
    const res = makeResponse();

    await controller.POST(makeRequest({ body }), res);

    expect(create.execute).toHaveBeenCalledWith(body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      status: 'success',
      message: 'Funcionário criado com sucesso',
    });
  });

  it('PUT should update the employee and answer 204', async () => {
    const { controller, update } = setup();
    const body = { name: 'João Pereira' };
    const res = makeResponse();

    await controller.PUT(
      makeRequest({ params: { id: IDS.employee }, body }),
      res,
    );

    expect(update.execute).toHaveBeenCalledWith(IDS.employee, body);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });

  it('DELETE should delete the employee and answer 204', async () => {
    const { controller, remove } = setup();
    const res = makeResponse();

    await controller.DELETE(makeRequest({ params: { id: IDS.employee } }), res);

    expect(remove.execute).toHaveBeenCalledWith(IDS.employee);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });
});
