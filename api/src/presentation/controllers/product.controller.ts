import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
import { CreateUseCase } from '@/application/use-case/product/create.useCase';
import { UpdateUseCase } from '@/application/use-case/product/update.useCase';
import { DeleteUseCase } from '@/application/use-case/product/delete.useCase';

import { ProductData } from '@/domain/entities/product.entity';

export class ProductController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly createUseCase: CreateUseCase,
    protected readonly updateUseCase: UpdateUseCase,
    protected readonly deleteUseCase: DeleteUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const skip = Number(req.query.skip);
    const limit = Number(req.query.limit);
    const filters = { categoryId: req.query.categoryId as string };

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

  PUT = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const body = req.body as ProductData;

    await this.updateUseCase.execute(id, body);

    return res.status(204).send();
  };

  DELETE = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    await this.deleteUseCase.execute(id);

    return res.status(204).send();
  };
}
