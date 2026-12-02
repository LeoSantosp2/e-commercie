import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/category/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/category/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/category/create.useCase';
import { UpdateUseCase } from '@/application/use-case/category/update.useCase';
import { DeleteUseCase } from '@/application/use-case/category/delete.useCase';

import { CategoryData } from '@/domain/entities/category.entity';

export class CategoryController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly listOneUseCase: ListOneUseCase,
    protected readonly createUseCase: CreateUseCase,
    protected readonly updateUseCase: UpdateUseCase,
    protected readonly deleteUseCase: DeleteUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const categories = await this.listAllUseCase.execute();

    return res.json(categories);
  };

  SHOW = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    const category = await this.listOneUseCase.execute(id);

    return res.json(category);
  };

  POST = async (req: Request, res: Response) => {
    const body = req.body as CategoryData;

    await this.createUseCase.execute(body);

    return res.status(201).json({
      status: 'success',
      message: 'Categoria criada com sucesso',
    });
  };

  PUT = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const body = req.body as CategoryData;

    await this.updateUseCase.execute(id, body);

    return res.status(204).send();
  };

  DELETE = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    await this.deleteUseCase.execute(id);

    return res.status(204).send();
  };
}
