import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/customer/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/customer/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/customer/create.useCase';
import { UpdateUseCase } from '@/application/use-case/customer/update.useCase';
import { DeleteUseCase } from '@/application/use-case/customer/delete.useCase';

import {
  CustomerData,
  UpdateCustomerData,
} from '@/domain/entities/customer.entity';

export class CustomerController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly listOneUseCase: ListOneUseCase,
    protected readonly createUseCase: CreateUseCase,
    protected readonly updateUseCase: UpdateUseCase,
    protected readonly deleteUseCase: DeleteUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const customers = await this.listAllUseCase.execute();

    return res.json(customers);
  };

  SHOW = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    const customer = await this.listOneUseCase.execute(id);

    return res.json(customer);
  };

  POST = async (req: Request, res: Response) => {
    const body = req.body as CustomerData;

    await this.createUseCase.execute(body);

    return res.status(201).json({
      status: 'success',
      message: 'Cliente criado com sucesso',
    });
  };

  PUT = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const body = req.body as UpdateCustomerData;

    await this.updateUseCase.execute(id, body);

    return res.status(204).send();
  };

  DELETE = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    await this.deleteUseCase.execute(id);

    return res.status(204).send();
  };
}
