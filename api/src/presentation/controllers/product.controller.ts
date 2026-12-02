import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';

export class ProductController {
  constructor(protected readonly listAllUseCase: ListAllUseCase) {}

  GET = async (req: Request, res: Response) => {
    const skip = Number(req.query.skip);
    const limit = Number(req.query.limit);
    const filters = { categoryId: req.query.categoryId as string };

    const products = await this.listAllUseCase.execute(skip, limit, filters);

    return res.json(products);
  };
}
