import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/product/listAll.useCase';
import { ListOneUseCase } from '@/application/use-case/product/listOne.useCase';
import { CreateUseCase } from '@/application/use-case/product/create.useCase';
import { UpdateUseCase } from '@/application/use-case/product/update.useCase';
import { DeleteUseCase } from '@/application/use-case/product/delete.useCase';

import { ProductData, Size } from '@/domain/entities/product.entity';

// Number('') é 0: um preço vazio deve ser recusado, e não virar um limite
const parsePrice = (value: unknown) => {
  if (value === undefined) return undefined;

  return typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
};

// Um parâmetro repetido chega como lista e vira um nome vazio, que é recusado
const parseName = (value: unknown) => {
  if (value === undefined) return undefined;

  return typeof value === 'string' ? value.trim() : '';
};

export class ProductController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly listOneUseCase: ListOneUseCase,
    protected readonly createUseCase: CreateUseCase,
    protected readonly updateUseCase: UpdateUseCase,
    protected readonly deleteUseCase: DeleteUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const skip = Number(req.query.skip);
    const limit = Number(req.query.limit);
    const filters = {
      categoryId: req.query.categoryId as string,
      size: req.query.size as Size | undefined,
      minPrice: parsePrice(req.query.minPrice),
      maxPrice: parsePrice(req.query.maxPrice),
      name: parseName(req.query.name),
    };

    const products = await this.listAllUseCase.execute(skip, limit, filters);

    return res.json(products);
  };

  SHOW = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    const product = await this.listOneUseCase.execute(id);

    return res.json(product);
  };

  POST = async (req: Request, res: Response) => {
    const body = req.body as ProductData;

    const id = await this.createUseCase.execute(body);

    return res.status(201).json({
      status: 'success',
      message: 'Produto criado com sucesso',
      id,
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
