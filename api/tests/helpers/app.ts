import express, { Router } from 'express';

import { JwtAccessTokenProvider } from '@/infrastructure/security/jwt.access.token.provider';
import { errorHandler } from '@/presentation/middlewares/error.handler';

// Monta uma aplicação mínima com um único router, igual ao app.ts
export const makeRouterApp = (router: Router) => {
  const app = express();

  app.use(express.json());
  app.use('/api', router);
  app.use(errorHandler);

  return app;
};

// Converte um valor como ele chega no corpo da resposta (datas viram string)
export const asJson = (value: unknown) => JSON.parse(JSON.stringify(value));

// Header Authorization com um token real, assinado com o segredo de teste
export const bearer = (userId: string) =>
  `Bearer ${new JwtAccessTokenProvider().sign({ sub: userId })}`;

// Substitui os rate limiters por middlewares que só marcam a resposta, para
// que os testes de rotas não esbarrem no limite. O limitador em si é testado
// em tests/presentation/middlewares/rate.limit.test.ts
export const rateLimitMockModule = () => {
  const tag =
    (name: string) =>
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      res.setHeader('x-rate-limit', name);
      next();
    };

  return {
    createRateLimit: () => tag('custom'),
    loginRateLimit: tag('login'),
    createCustomerRateLimit: tag('create-customer'),
    createEmployeeRateLimit: tag('create-employee'),
  };
};
