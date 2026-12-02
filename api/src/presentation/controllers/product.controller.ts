import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
import { CreateUseCase } from '@/application/use-case/product/create.useCase';

import { ProductData } from '@/domain/entities/product.entity';

export class ProductController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly createUseCase: CreateUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const skip = Number(req.query.skip);
    const limit = Number(req.query.limit);
    const filters = { categoryId: req.query.categoryId as string };

    console.log(filters);

    const products = await this.listAllUseCase.execute(skip, limit, filters);

    return res.json(products);
  };

  POST = async (req: Request, res: Response) => {
    const body = req.body as ProductData;

    await this.createUseCase.execute(body);

    return res.status(201).json({
      status: 'success',
      message: 'Produto criado com sucesso',
    });
  };
}
