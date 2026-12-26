import { rateLimit } from 'express-rate-limit';

import { TooManyRequestsError } from '@/domain/errors/app.error';

const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 20;

// Cada chamada cria um limitador com contador próprio, então atingir o limite
// em uma rota não bloqueia as demais
export const createRateLimit = () =>
  rateLimit({
    windowMs: WINDOW_MINUTES * 60 * 1000,
    limit: MAX_ATTEMPTS,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(
        new TooManyRequestsError(
          `Muitas tentativas. Tente novamente em ${WINDOW_MINUTES} minutos`,
        ),
      );
    },
  });

export const loginRateLimit = createRateLimit();
export const createCustomerRateLimit = createRateLimit();
export const createEmployeeRateLimit = createRateLimit();
