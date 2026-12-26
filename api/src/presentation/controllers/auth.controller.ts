import { Request, Response } from 'express';

import { LoginUseCase } from '@/application/use-case/auth/login.useCase';

import { LoginData } from '@/domain/entities/auth.entity';

export class AuthController {
  constructor(protected readonly loginUseCase: LoginUseCase) {}

  LOGIN = async (req: Request, res: Response) => {
    const body = req.body as LoginData;

    const auth = await this.loginUseCase.execute(body);

    return res.json(auth);
  };
}
