import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/employee/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/employee/create.useCase';

import { EmployeeData } from '@/domain/entities/employee.entity';

export class EmployeeController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly listOneUseCase: ListOneUseCase,
    protected readonly createUseCase: CreateUseCase,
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

  POST = async (req: Request, res: Response) => {
    const body = req.body as EmployeeData;

    await this.createUseCase.execute(body);

    return res.status(201).json({
      status: 'success',
      message: 'Funcionário criado com sucesso',
    });
  };
}
