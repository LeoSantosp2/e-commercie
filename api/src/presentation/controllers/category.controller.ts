import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/category/listAll.useCase';
import { CreateUseCase } from '@/application/use-case/category/create.useCase';

import { CategoryData } from '@/domain/entities/category.entity';

export class CategoryController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly createUseCase: CreateUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const categories = await this.listAllUseCase.execute();

    return res.json(categories);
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
