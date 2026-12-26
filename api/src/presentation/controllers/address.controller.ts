import { Request, Response } from 'express';

import { CreateUseCase } from '@/application/use-case/address/create.useCase';

import { AddressData } from '@/domain/entities/address.entity';

export class AddressController {
  constructor(protected readonly createUseCase: CreateUseCase) {}

  POST = async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;
    const body = req.body as AddressData;

    await this.createUseCase.execute(customerId, body);

    return res.status(201).json({
      status: 'success',
      message: 'Endereço criado com sucesso',
    });
  };
}
