import { Request, Response } from 'express';

import { LoginUseCase } from '@/application/use-case/auth/login.useCase';
import { RefreshUseCase } from '@/application/use-case/auth/refresh.useCase';

import { LoginData, RefreshData } from '@/domain/entities/auth.entity';

export class AuthController {
  constructor(
    protected readonly loginUseCase: LoginUseCase,
    protected readonly refreshUseCase: RefreshUseCase,
  ) {}

  LOGIN = async (req: Request, res: Response) => {
    const body = req.body as LoginData;

    const auth = await this.loginUseCase.execute(body);

    return res.json(auth);
  };

  REFRESH = async (req: Request, res: Response) => {
    const body = req.body as RefreshData;

    const tokens = await this.refreshUseCase.execute(body);

    return res.json(tokens);
  };
}
