import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/category/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/category/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/category/create.useCase';

import { CategoryData } from '@/domain/entities/category.entity';

export class CategoryController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly listOneUseCase: ListOneUseCase,
    protected readonly createUseCase: CreateUseCase,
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
}
