import { Request, Response } from 'express';

import { ListAllUseCase } from '@/application/use-case/address/listAll.useCase';
import { CreateUseCase } from '@/application/use-case/address/create.useCase';
import { UpdateUseCase } from '@/application/use-case/address/update.useCase';
import { DeleteUseCase } from '@/application/use-case/address/delete.useCase';

import { AddressData } from '@/domain/entities/address.entity';

export class AddressController {
  constructor(
    protected readonly listAllUseCase: ListAllUseCase,
    protected readonly createUseCase: CreateUseCase,
    protected readonly updateUseCase: UpdateUseCase,
    protected readonly deleteUseCase: DeleteUseCase,
  ) {}

  GET = async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;

    const addresses = await this.listAllUseCase.execute(customerId);

    return res.json(addresses);
  };

  POST = async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;
    const body = req.body as AddressData;

    await this.createUseCase.execute(customerId, body);

    return res.status(201).json({
      status: 'success',
      message: 'Endereço criado com sucesso',
    });
  };

  PUT = async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;
    const addressId = req.params.addressId as string;
    const body = req.body as AddressData;

    await this.updateUseCase.execute(customerId, addressId, body);

    return res.status(204).send();
  };

  DELETE = async (req: Request, res: Response) => {
    const customerId = req.params.customerId as string;
    const addressId = req.params.addressId as string;

    await this.deleteUseCase.execute(customerId, addressId);

    return res.status(204).send();
  };
}
