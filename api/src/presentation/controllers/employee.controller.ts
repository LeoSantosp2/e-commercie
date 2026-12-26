import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';

export class EmployeeController {
  constructor(protected readonly listAllUseCase: ListAllUseCase) {}

  GET = async (req: Request, res: Response) => {
    const employees = await this.listAllUseCase.execute();

    return res.json(employees);
  };
}
