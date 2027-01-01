import { Request, Response } from 'express';

import { ListByProductUseCase } from '@/application/use-case/review/listByProduct.useCase';
import { CreateUseCase } from '@/application/use-case/review/create.useCase';
import { UpdateUseCase } from '@/application/use-case/review/update.useCase';
import { DeleteUseCase } from '@/application/use-case/review/delete.useCase';

import { ReviewData } from '@/domain/entities/review.entity';

// O autor é sempre o usuário autenticado: as rotas de escrita exigem o
// ensureAuthenticated, que preenche o req.user
export class ReviewController {
  constructor(
    protected readonly listByProductUseCase: ListByProductUseCase,
    protected readonly createUseCase: CreateUseCase,
    protected readonly updateUseCase: UpdateUseCase,
    protected readonly deleteUseCase: DeleteUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const productId = req.params.productId as string;
    const skip = Number(req.query.skip);
    const limit = Number(req.query.limit);

    const reviews = await this.listByProductUseCase.execute(
      productId,
      skip,
      limit,
    );

    return res.json(reviews);
  };

  POST = async (req: Request, res: Response) => {
    const productId = req.params.productId as string;
    const body = req.body as ReviewData;

    await this.createUseCase.execute(productId, req.user!.id, body);

    return res.status(201).json({
      status: 'success',
      message: 'Avaliação criada com sucesso',
    });
  };

  PUT = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const body = req.body as ReviewData;

    await this.updateUseCase.execute(id, req.user!.id, body);

    return res.status(204).send();
  };

  DELETE = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    await this.deleteUseCase.execute(id, req.user!.id);

    return res.status(204).send();
  };
}
