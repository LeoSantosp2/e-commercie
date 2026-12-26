import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/customer/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/customer/listOne.useCase';

export class CustomerController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly listOneUseCase: ListOneUseCase,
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
}
