import { Request, Response } from 'express';

import { ListByProductUseCase } from '@/application/use-case/image/listByProduct.useCase';
import { CreateUseCase } from '@/application/use-case/image/create.useCase';
import { UpdateUseCase } from '@/application/use-case/image/update.useCase';
import { DeleteUseCase } from '@/application/use-case/image/delete.useCase';

import { ImageData } from '@/domain/entities/image.entity';

export class ImageController {
  constructor(
    protected readonly listByProductUseCase: ListByProductUseCase,
    protected readonly createUseCase: CreateUseCase,
    protected readonly updateUseCase: UpdateUseCase,
    protected readonly deleteUseCase: DeleteUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const productId = req.params.productId as string;

    const images = await this.listByProductUseCase.execute(productId);

    return res.json(images);
  };

  POST = async (req: Request, res: Response) => {
    const productId = req.params.productId as string;
    const files = (req.files ?? []) as Express.Multer.File[];

    await this.createUseCase.execute(
      productId,
      files.map((file) => file.filename),
    );

    return res.status(201).json({
      status: 'success',
      message: 'Imagens enviadas com sucesso',
    });
  };

  PUT = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const body = req.body as ImageData;

    await this.updateUseCase.execute(id, body);

    return res.status(204).send();
  };

  DELETE = async (req: Request, res: Response) => {
    const id = req.params.id as string;

    await this.deleteUseCase.execute(id);

    return res.status(204).send();
  };
}
