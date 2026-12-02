import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/category/listAll.useCase';

export class CategoryController {
  constructor(protected readonly listAllUseCase: ListAllUseCase) {}

  GET = async (req: Request, res: Response) => {
    const categories = await this.listAllUseCase.execute();

    return res.json(categories);
  };
}
