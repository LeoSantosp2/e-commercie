import app from './app';

import env from './infrastructure/config/env';

import { logger } from './presentation/utils/logger';

app.listen(env.API_PORT, () =>
  logger.success(`Server is running on port ${env.API_PORT} [${env.NODE_ENV}]`),
);
