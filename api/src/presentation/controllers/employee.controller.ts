import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/employee/listOne.useCase';

export class EmployeeController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly listOneUseCase: ListOneUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const employees = await this.listAllUseCase.execute();

    return res.json(employees);
  };

  SHOW = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    const employee = await this.listOneUseCase.execute(id);

    return res.json(employee);
  };
}
