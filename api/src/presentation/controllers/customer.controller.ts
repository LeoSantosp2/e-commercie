import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/customer/listAll.useCase';

export class CustomerController {
  constructor(protected readonly listAllUseCase: ListAllUseCase) {}

  GET = async (req: Request, res: Response) => {
    const customers = await this.listAllUseCase.execute();

    return res.json(customers);
  };
}
