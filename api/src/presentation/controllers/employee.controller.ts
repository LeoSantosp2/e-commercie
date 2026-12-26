import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/employee/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/employee/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/employee/create.useCase';
import { UpdateUseCase } from '@/application/use-case/employee/update.useCase';
import { DeleteUseCase } from '@/application/use-case/employee/delete.useCase';

import {
  EmployeeData,
  UpdateEmployeeData,
} from '@/domain/entities/employee.entity';

export class EmployeeController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly listOneUseCase: ListOneUseCase,
    protected readonly createUseCase: CreateUseCase,
    protected readonly updateUseCase: UpdateUseCase,
    protected readonly deleteUseCase: DeleteUseCase,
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

  PUT = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const body = req.body as UpdateEmployeeData;

    await this.updateUseCase.execute(id, body);

    return res.status(204).send();
  };

  DELETE = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    await this.deleteUseCase.execute(id);

    return res.status(204).send();
  };
}
